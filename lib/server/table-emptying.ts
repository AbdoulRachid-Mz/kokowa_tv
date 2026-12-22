// lib/server/table-emptying.ts
// Vidage d'une ou plusieurs tables (les lignes, jamais la structure).
//
// Règle pour les tables qui référencent une table vidée :
//  - lien obligatoire (NOT NULL) : ses lignes ne peuvent pas survivre, elle est vidée aussi ;
//  - lien facultatif : ses lignes sont conservées et le lien est remis à NULL, même si la
//    contrainte est en ON DELETE CASCADE (vider les régions n'efface pas les éditions).
import type { PoolClient } from "pg";
import { pool } from "@/lib/db/neon-client";
import { PROTECTED_TABLES, type EmptyTablesPlan } from "@/lib/protected-tables";
import { purgeRealtime, type RealtimePurge } from "@/lib/realtime/rtdb-sync";

/** Refus dont le message est destiné à l'utilisateur. */
export class EmptyTablesError extends Error {}

interface ForeignKey {
  child: string;
  column: string;
  parent: string;
  required: boolean;
}

const quote = (identifier: string) => `"${identifier.replace(/"/g, '""')}"`;

async function readSchema(client: PoolClient) {
  const tables = await client.query<{ name: string }>(
    `SELECT relname AS name FROM pg_class
      WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p')`,
  );
  const foreignKeys = await client.query<ForeignKey>(
    `SELECT child.relname AS child, col.attname AS "column", parent.relname AS parent,
            col.attnotnull AS required
       FROM pg_constraint fk
       JOIN pg_class child ON child.oid = fk.conrelid
       JOIN pg_class parent ON parent.oid = fk.confrelid
       JOIN pg_attribute col ON col.attrelid = fk.conrelid AND col.attnum = ANY(fk.conkey)
      WHERE fk.contype = 'f' AND fk.connamespace = 'public'::regnamespace`,
  );
  return { tables: new Set(tables.rows.map((row) => row.name)), foreignKeys: foreignKeys.rows };
}

function resolveTables(requested: string[], tables: Set<string>, foreignKeys: ForeignKey[]): Set<string> {
  if (requested.length === 0) throw new EmptyTablesError("Aucune table sélectionnée.");
  for (const table of requested) {
    if (!tables.has(table)) throw new EmptyTablesError(`Table inconnue : ${table}.`);
    if (PROTECTED_TABLES.includes(table)) throw new EmptyTablesError(`La table « ${table} » est protégée.`);
  }

  const targets = new Set(requested);
  // Un Set parcouru avec for…of visite aussi les éléments ajoutés pendant le parcours.
  for (const parent of targets) {
    for (const fk of foreignKeys) {
      if (fk.parent !== parent || !fk.required || targets.has(fk.child)) continue;
      if (PROTECTED_TABLES.includes(fk.child)) {
        throw new EmptyTablesError(`Impossible de vider « ${parent} » : la table protégée « ${fk.child} » en dépend.`);
      }
      targets.add(fk.child);
    }
  }
  return targets;
}

/** Ordre de vidage : les tables enfants avant leurs parents. */
function deletionOrder(targets: Set<string>, foreignKeys: ForeignKey[]): string[] {
  const remaining = new Set(targets);
  const order: string[] = [];
  const isFree = (table: string, requiredOnly: boolean) =>
    !foreignKeys.some(
      (fk) =>
        fk.parent === table &&
        fk.child !== table &&
        remaining.has(fk.child) &&
        (fk.required || !requiredOnly),
    );

  while (remaining.size > 0) {
    const candidates = [...remaining];
    const next = candidates.find((t) => isFree(t, false)) ?? candidates.find((t) => isFree(t, true));
    if (!next) throw new EmptyTablesError("Dépendance circulaire entre les tables sélectionnées.");
    order.push(next);
    remaining.delete(next);
  }
  return order;
}

async function buildPlan(client: PoolClient, requested: string[]) {
  const { tables, foreignKeys } = await readSchema(client);
  const targets = resolveTables(requested, tables, foreignKeys);

  const plan: EmptyTablesPlan = { emptied: [], detached: [] };
  for (const table of [...targets].sort()) {
    const { rows } = await client.query(`SELECT COUNT(*)::int AS count FROM ${quote(table)}`);
    plan.emptied.push({ table, rows: rows[0].count, requested: requested.includes(table) });
  }
  for (const fk of foreignKeys) {
    if (!targets.has(fk.parent) || targets.has(fk.child)) continue;
    const { rows } = await client.query(`SELECT COUNT(${quote(fk.column)})::int AS count FROM ${quote(fk.child)}`);
    if (rows[0].count > 0) plan.detached.push({ table: fk.child, column: fk.column, rows: rows[0].count });
  }
  return { plan, targets, foreignKeys };
}

/** Éléments en temps réel à retirer, à lire avant le vidage. */
async function collectRealtime(client: PoolClient, targets: Set<string>): Promise<RealtimePurge | null> {
  if (targets.has("competition_editions")) {
    const { rows } = await client.query<{ id: number }>("SELECT id FROM competition_editions");
    return { editionIds: rows.map((row) => row.id), subGroups: [], matches: [] };
  }
  if (!targets.has("matches")) return null;

  const { rows } = await client.query<{ matchId: number | null; subGroupId: number; editionId: number }>(
    `SELECT m.id AS "matchId", s.id AS "subGroupId", p.edition_id AS "editionId"
       FROM sub_groups s
       JOIN phase_groups g ON g.id = s.group_id
       JOIN phases p ON p.id = g.phase_id
       LEFT JOIN matches m ON m.sub_group_id = s.id`,
  );
  const subGroups = new Map(rows.map(({ subGroupId, editionId }) => [subGroupId, { subGroupId, editionId }]));
  return {
    editionIds: [],
    subGroups: targets.has("sub_groups") ? [...subGroups.values()] : [],
    matches: rows.flatMap(({ matchId, ...parent }) => (matchId === null ? [] : [{ matchId, ...parent }])),
  };
}

/** Ce que le vidage emporterait, sans rien modifier. */
export async function planEmptyTables(requested: string[]): Promise<EmptyTablesPlan> {
  const client = await pool.connect();
  try {
    return (await buildPlan(client, requested)).plan;
  } finally {
    client.release();
  }
}

/**
 * Vide les tables dans une seule transaction. `confirmed` est la liste des tables que
 * l'utilisateur a vue et acceptée : tout écart avec le plan réel annule l'opération.
 */
export async function emptyTables(requested: string[], confirmed: string[]): Promise<EmptyTablesPlan> {
  const client = await pool.connect();
  let plan: EmptyTablesPlan;
  let realtime: RealtimePurge | null;

  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL lock_timeout = '10s'");
    const { tables, foreignKeys } = await readSchema(client);
    const locked = [...resolveTables(requested, tables, foreignKeys)].sort();
    await client.query(`LOCK TABLE ${locked.map(quote).join(", ")} IN SHARE ROW EXCLUSIVE MODE`);

    const built = await buildPlan(client, requested);
    plan = built.plan;
    const planned = plan.emptied.map(({ table }) => table);
    if (planned.join() !== [...confirmed].sort().join()) {
      throw new EmptyTablesError("Les tables concernées ont changé. Relisez la liste puis confirmez à nouveau.");
    }

    realtime = await collectRealtime(client, built.targets);
    const done = new Set<string>();
    for (const table of deletionOrder(built.targets, built.foreignKeys)) {
      for (const fk of built.foreignKeys) {
        if (fk.parent !== table || fk.required || done.has(fk.child)) continue;
        const column = quote(fk.column);
        await client.query(`UPDATE ${quote(fk.child)} SET ${column} = NULL WHERE ${column} IS NOT NULL`);
      }
      await client.query(`DELETE FROM ${quote(table)}`);
      done.add(table);
    }
    await client.query("COMMIT");
  } catch (error: any) {
    await client.query("ROLLBACK").catch(() => {});
    if (error?.code === "55P03") {
      throw new EmptyTablesError("La base est occupée par une autre opération. Réessayez dans un instant.");
    }
    throw error;
  } finally {
    client.release();
  }

  if (realtime) await purgeRealtime(realtime);
  return plan;
}
