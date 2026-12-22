// lib/server/entity-deletion.ts
// Suppression d'une entité et de ses données liées.
//
// Tout passe par une seule transaction : soit l'élément et ses données liées sont
// supprimés, soit rien ne l'est. Le temps réel (RTDB, lu par l'app mobile) est
// nettoyé après le COMMIT.
import type { PoolClient } from "pg";
import { revalidatePath } from "next/cache";
import { pool } from "@/lib/db/neon-client";
import { purgeRealtime, type RealtimePurge } from "@/lib/realtime/rtdb-sync";
import type { DeletionCount, DeletionImpact } from "@/lib/deletable-entities";

export type CoreEntityType =
  | "competition"
  | "edition"
  | "phase"
  | "phase-group"
  | "sub-group"
  | "match"
  | "fighter"
  | "region"
  | "referee"
  | "coach";

type DeletionErrorCode = "not_found" | "blocked" | "has_dependents";

/** Refus de suppression dont le message est destiné à l'utilisateur. */
export class DeletionError extends Error {
  readonly status: number;
  constructor(
    readonly code: DeletionErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DeletionError";
    this.status = code === "not_found" ? 404 : 409;
  }
}

const ENTITIES: Record<CoreEntityType, { table: string; notFound: string; deleted: string }> = {
  competition: { table: "competitions", notFound: "Compétition non trouvée", deleted: "Compétition supprimée avec succès" },
  edition: { table: "competition_editions", notFound: "Édition non trouvée", deleted: "Édition supprimée avec succès" },
  phase: { table: "phases", notFound: "Phase non trouvée", deleted: "Phase supprimée avec succès" },
  "phase-group": { table: "phase_groups", notFound: "Groupe de phase non trouvé", deleted: "Groupe de phase supprimé avec succès" },
  "sub-group": { table: "sub_groups", notFound: "Rencontre non trouvée", deleted: "Rencontre supprimée avec succès" },
  match: { table: "matches", notFound: "Combat non trouvé", deleted: "Combat supprimé avec succès" },
  fighter: { table: "fighters", notFound: "Lutteur non trouvé", deleted: "Lutteur supprimé avec succès" },
  region: { table: "regions", notFound: "Région non trouvée", deleted: "Région supprimée avec succès" },
  referee: { table: "referees", notFound: "Arbitre non trouvé", deleted: "Arbitre supprimé avec succès" },
  coach: { table: "coaches", notFound: "Coach non trouvé", deleted: "Coach supprimé avec succès" },
};

/** Alias SQL de chaque niveau de la hiérarchie d'une compétition, du haut vers le bas. */
const LEVEL_ALIAS = {
  competition: "c",
  edition: "e",
  phase: "p",
  "phase-group": "g",
  "sub-group": "s",
  match: "m",
} as const;
type HierarchyType = keyof typeof LEVEL_ALIAS;

const isHierarchyType = (type: CoreEntityType): type is HierarchyType => type in LEVEL_ALIAS;

interface Analysis extends DeletionImpact {
  realtime: RealtimePurge | null;
  commentTargets: CommentTargets | null;
}

/** Éléments supprimés qui peuvent porter des commentaires. */
interface CommentTargets {
  matchIds: number[];
  competitionIds: number[];
}

// messages.entity_id n'a pas de clé étrangère (il vise plusieurs tables) : la base ne
// supprime pas elle-même les commentaires d'un combat ou d'une compétition.
const COMMENTS_ON_TARGETS = `(
  (entity_type = 'match' AND entity_id = ANY($1::int[]))
  OR (entity_type = 'competition' AND entity_id = ANY($2::int[]))
)`;

async function analyzeHierarchy(client: PoolClient, type: HierarchyType, id: number): Promise<Analysis> {
  const { rows } = await client.query(
    `SELECT e.id AS edition, p.id AS phase, g.id AS "group", s.id AS sub_group, m.id AS match
       FROM competitions c
       LEFT JOIN competition_editions e ON e.competition_id = c.id
       LEFT JOIN phases p ON p.edition_id = e.id
       LEFT JOIN phase_groups g ON g.phase_id = p.id
       LEFT JOIN sub_groups s ON s.group_id = g.id
       LEFT JOIN matches m ON m.sub_group_id = s.id
      WHERE ${LEVEL_ALIAS[type]}.id = $1`,
    [id],
  );

  const distinct = (key: string): number[] => [
    ...new Set(rows.map((row) => row[key]).filter((value) => value != null).map(Number)),
  ];
  const editions = distinct("edition");
  const matches = distinct("match");

  const depth = Object.keys(LEVEL_ALIAS).indexOf(type);
  const dependents: DeletionCount[] = [
    { label: "édition(s)", count: editions.length },
    { label: "phase(s)", count: distinct("phase").length },
    { label: "groupe(s)", count: distinct("group").length },
    { label: "rencontre(s)", count: distinct("sub_group").length },
    { label: "combat(s)", count: matches.length },
  ].slice(depth);

  const wholeEditions = type === "competition" || type === "edition";
  const { rows: extra } = await client.query(
    `SELECT
       (SELECT COUNT(*) FROM fighter_cards WHERE match_id = ANY($1::int[]))::int AS cards,
       (SELECT COUNT(*) FROM edition_fighters WHERE edition_id = ANY($2::int[]))::int AS fighters,
       (SELECT COUNT(*) FROM edition_regions WHERE edition_id = ANY($2::int[]))::int AS regions,
       (SELECT COUNT(*) FROM fighter_achievements WHERE edition_id = ANY($2::int[]))::int AS achievements`,
    [matches, wholeEditions ? editions : []],
  );
  dependents.push(
    { label: "carton(s)", count: extra[0].cards },
    { label: "inscription(s) de lutteurs", count: extra[0].fighters },
    { label: "inscription(s) de régions", count: extra[0].regions },
    { label: "palmarès", count: extra[0].achievements },
  );

  const commentTargets: CommentTargets = {
    matchIds: matches,
    competitionIds: type === "competition" ? [id] : [],
  };
  // Les réponses partent avec leur commentaire (parent_message_id en ON DELETE CASCADE).
  const { rows: comments } = await client.query(
    `WITH RECURSIVE thread AS (
       SELECT id FROM messages WHERE ${COMMENTS_ON_TARGETS}
       UNION
       SELECT reply.id FROM messages reply JOIN thread ON reply.parent_message_id = thread.id
     )
     SELECT COUNT(*)::int AS count FROM thread`,
    [commentTargets.matchIds, commentTargets.competitionIds],
  );
  dependents.push({ label: "commentaire(s)", count: comments[0].count });

  const subGroups = new Map<number, number>();
  for (const row of rows) {
    if (row.sub_group != null) subGroups.set(Number(row.sub_group), Number(row.edition));
  }

  return {
    dependents,
    blockers: [],
    commentTargets,
    realtime: {
      editionIds: wholeEditions ? editions : [],
      subGroups:
        wholeEditions || type === "match"
          ? []
          : [...subGroups].map(([subGroupId, editionId]) => ({ subGroupId, editionId })),
      matches: wholeEditions
        ? []
        : rows
            .filter((row) => row.match != null)
            .map((row) => ({
              matchId: Number(row.match),
              subGroupId: Number(row.sub_group),
              editionId: Number(row.edition),
            })),
    },
  };
}

type CountQuery = [label: string, sql: string];

/** Entités hors hiérarchie : ce qui bloque la suppression, et ce qui part avec. */
const REFERENCES: Record<
  Exclude<CoreEntityType, HierarchyType>,
  { blockers: CountQuery[]; dependents: CountQuery[] }
> = {
  fighter: {
    blockers: [
      ["combat(s)", "matches WHERE $1 IN (fighter1_id, fighter2_id, winner_fighter_id, loser_fighter_id)"],
      ["édition(s) remportée(s)", "competition_editions WHERE winner_fighter_id = $1"],
    ],
    dependents: [
      ["transfert(s)", "fighter_transfers WHERE fighter_id = $1"],
      ["inscription(s) à des éditions", "edition_fighters WHERE fighter_id = $1"],
      ["palmarès", "fighter_achievements WHERE fighter_id = $1"],
      ["carton(s)", "fighter_cards WHERE fighter_id = $1"],
    ],
  },
  region: {
    // competition_editions est en ON DELETE CASCADE sur la région : sans ce blocage,
    // supprimer une région effacerait des éditions entières avec leurs combats.
    blockers: [
      ["lutteur(s)", "fighters WHERE region_id = $1"],
      ["coach(s)", "coaches WHERE region_id = $1"],
      ["arbitre(s)", "referees WHERE region_id = $1"],
      ["compétition(s)", "competitions WHERE region_id = $1"],
      ["édition(s)", "competition_editions WHERE $1 IN (region_id, winner_region_id)"],
      ["rencontre(s)", "sub_groups WHERE $1 IN (region1_id, region2_id)"],
      ["transfert(s)", "fighter_transfers WHERE $1 IN (from_region_id, to_region_id)"],
    ],
    dependents: [
      ["inscription(s) à des éditions", "edition_regions WHERE region_id = $1"],
      ["inscription(s) de lutteurs", "edition_fighters WHERE region_id = $1"],
      ["palmarès", "fighter_achievements WHERE region_id = $1"],
    ],
  },
  referee: {
    blockers: [
      ["rencontre(s)", "sub_groups WHERE main_referee_id = $1"],
      ["combat(s)", "matches WHERE referee_id = $1"],
    ],
    dependents: [],
  },
  coach: { blockers: [], dependents: [] },
};

async function countAll(client: PoolClient, queries: CountQuery[], id: number): Promise<DeletionCount[]> {
  if (queries.length === 0) return [];
  const columns = queries.map(([, from], i) => `(SELECT COUNT(*) FROM ${from})::int AS c${i}`);
  const { rows } = await client.query(`SELECT ${columns.join(", ")}`, [id]);
  return queries.map(([label], i) => ({ label, count: rows[0][`c${i}`] }));
}

async function analyze(client: PoolClient, type: CoreEntityType, id: number, lock: boolean): Promise<Analysis> {
  const { table, notFound } = ENTITIES[type];
  const { rowCount } = await client.query(
    `SELECT 1 FROM ${table} WHERE id = $1 ${lock ? "FOR UPDATE" : ""}`,
    [id],
  );
  if (!rowCount) throw new DeletionError("not_found", notFound);

  const analysis: Analysis = isHierarchyType(type)
    ? await analyzeHierarchy(client, type, id)
    : {
        blockers: await countAll(client, REFERENCES[type].blockers, id),
        dependents: await countAll(client, REFERENCES[type].dependents, id),
        realtime: null,
        commentTargets: null,
      };

  const present = (counts: DeletionCount[]) => counts.filter(({ count }) => count > 0);
  return { ...analysis, blockers: present(analysis.blockers), dependents: present(analysis.dependents) };
}

export const describeCounts = (counts: DeletionCount[]) =>
  counts.map(({ label, count }) => `${count} ${label}`).join(", ");

/** Ce que la suppression emporterait, sans rien modifier. */
export async function getEntityDeletionImpact(type: CoreEntityType, id: number): Promise<DeletionImpact> {
  const client = await pool.connect();
  try {
    const { dependents, blockers } = await analyze(client, type, id, false);
    return { dependents, blockers };
  } finally {
    client.release();
  }
}

/**
 * Supprime une entité. Si elle contient des données liées, l'appelant doit l'avoir
 * explicitement accepté avec `cascade`, sinon la suppression est refusée.
 */
export async function removeEntity(
  type: CoreEntityType,
  id: number,
  { cascade = false }: { cascade?: boolean } = {},
): Promise<{ success: true; message: string }> {
  const { table, deleted } = ENTITIES[type];
  const client = await pool.connect();
  let realtime: RealtimePurge | null;

  try {
    await client.query("BEGIN");
    const analysis = await analyze(client, type, id, true);
    realtime = analysis.realtime;

    if (analysis.blockers.length > 0) {
      throw new DeletionError(
        "blocked",
        `Suppression impossible : encore lié à ${describeCounts(analysis.blockers)}.`,
      );
    }
    if (analysis.dependents.length > 0 && !cascade) {
      throw new DeletionError(
        "has_dependents",
        `Suppression impossible sans confirmation : contient ${describeCounts(analysis.dependents)}.`,
      );
    }

    if (analysis.commentTargets) {
      const { matchIds, competitionIds } = analysis.commentTargets;
      await client.query(`DELETE FROM messages WHERE ${COMMENTS_ON_TARGETS}`, [matchIds, competitionIds]);
    }
    // fighter_transfers n'est pas en ON DELETE CASCADE sur le lutteur.
    if (type === "fighter") {
      await client.query("DELETE FROM fighter_transfers WHERE fighter_id = $1", [id]);
    }
    await client.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    await client.query("COMMIT");
  } catch (error: any) {
    await client.query("ROLLBACK").catch(() => {});
    // 23503 : une donnée liée est apparue entre l'analyse et la suppression.
    if (error?.code === "23503") {
      throw new DeletionError("blocked", `Suppression impossible : encore utilisé dans « ${error.table} ».`);
    }
    throw error;
  } finally {
    client.release();
  }

  if (realtime) await purgeRealtime(realtime);
  revalidateEverything();
  return { success: true, message: deleted };
}

/** Une suppression en cascade touche des pages publiques et admin de tous niveaux. */
export function revalidateEverything() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Hors contexte Next (tests, scripts) : pas de cache à invalider.
  }
}
