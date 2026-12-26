// lib/server/public-pages.ts
// Données des pages publiques. Seules les compétitions, éditions et lutteurs
// actifs en sortent : ce que l'équipe masque dans l'administration reste masqué ici.
import { query, queryOne } from "@/lib/db/neon-client";
import { editionTimeline, type EditionTimeline } from "@/lib/editions/current";
import type { HomeRegion, HomeResult } from "@/lib/server/home-data";

export interface PublicEdition {
  id: number;
  number: number;
  year: number;
  theme: string | null;
  /** AAAA-MM-JJ */
  startDate: string | null;
  endDate: string | null;
  competition: string;
  competitionSlug: string;
  image: string | null;
  fighters: number;
  regions: number;
  /** Combats terminés */
  matches: number;
  winner: string | null;
  timeline: EditionTimeline;
}

const EDITION_SQL = `
  SELECT ce.id, ce.edition_number AS number, ce.year, NULLIF(TRIM(ce.theme), '') AS theme,
    TO_CHAR(ce.start_date, 'YYYY-MM-DD') AS "startDate",
    TO_CHAR(ce.end_date, 'YYYY-MM-DD') AS "endDate",
    c.name AS competition, c.slug AS "competitionSlug", c.featured_image AS image,
    (SELECT COUNT(*)::int FROM edition_fighters ef WHERE ef.edition_id = ce.id) AS fighters,
    (SELECT COUNT(*)::int FROM edition_regions er WHERE er.edition_id = ce.id) AS regions,
    COALESCE(stats.matches, 0) AS matches,
    COALESCE(stats.live, FALSE) AS live,
    NULLIF(TRIM(CONCAT(w.first_name, ' ', w.last_name)), '') AS winner
  FROM competition_editions ce
  JOIN competitions c ON c.id = ce.competition_id AND c.is_active
  LEFT JOIN fighters w ON w.id = ce.winner_fighter_id
  LEFT JOIN LATERAL (
    SELECT (COUNT(*) FILTER (WHERE m.status = 'completed'))::int AS matches,
      BOOL_OR(m.status IN ('live', 'round_break', 'reclamation')) AS live
    FROM phases p
    JOIN phase_groups pg ON pg.phase_id = p.id
    JOIN sub_groups sg ON sg.group_id = pg.id
    JOIN matches m ON m.sub_group_id = sg.id
    WHERE p.edition_id = ce.id
  ) stats ON TRUE
  WHERE ce.is_active`;

type EditionRow = Omit<PublicEdition, "timeline"> & { live: boolean };

const toEdition = ({ live, ...edition }: EditionRow): PublicEdition => ({
  ...edition,
  timeline: editionTimeline(edition.startDate, edition.endDate, live),
});

export async function getPublicEditions(): Promise<PublicEdition[]> {
  const rows = await query<EditionRow>(
    `${EDITION_SQL} ORDER BY COALESCE(ce.start_date, MAKE_DATE(ce.year, 1, 1)) DESC, ce.id DESC`,
  );
  return rows.map(toEdition);
}

export interface PublicCompetition {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  editions: PublicEdition[];
}

const COMPETITION_SQL = `
  SELECT id, name, slug, featured_image AS image,
    NULLIF(TRIM(REGEXP_REPLACE(COALESCE(description, ''), '<[^>]+>', ' ', 'g')), '') AS description
  FROM competitions
  WHERE is_active`;

type CompetitionRow = Omit<PublicCompetition, "editions">;

export async function getPublicCompetitions(): Promise<PublicCompetition[]> {
  const [competitions, editions] = await Promise.all([
    query<CompetitionRow>(`${COMPETITION_SQL} ORDER BY name`),
    getPublicEditions(),
  ]);
  return (
    competitions
      .map((competition) => ({
        ...competition,
        editions: editions.filter((edition) => edition.competitionSlug === competition.slug),
      }))
      // Les éditions sont triées de la plus récente à la plus ancienne
      .sort((a, b) => (b.editions[0]?.startDate ?? "").localeCompare(a.editions[0]?.startDate ?? ""))
  );
}

/** `slugOrId` : les anciens liens utilisent le numéro de la compétition. */
export async function getPublicCompetition(slugOrId: string): Promise<PublicCompetition | null> {
  const competition = await queryOne<CompetitionRow>(
    `${COMPETITION_SQL} AND (slug = $1 OR id::text = $1) ORDER BY (slug = $1) DESC LIMIT 1`,
    [slugOrId],
  );
  if (!competition) return null;
  const editions = await query<EditionRow>(
    `${EDITION_SQL} AND c.id = $1 ORDER BY ce.edition_number DESC`,
    [competition.id],
  );
  return { ...competition, editions: editions.map(toEdition) };
}

export interface PublicFighter {
  id: number;
  name: string;
  nickname: string | null;
  image: string | null;
  region: string | null;
  isChampion: boolean;
  /** Combats terminés gagnés */
  wins: number;
}

const FIGHTER_COLUMNS = `
  f.id, TRIM(CONCAT(f.first_name, ' ', f.last_name)) AS name, NULLIF(TRIM(f.nickname), '') AS nickname,
  f.profile_image AS image, f.is_champion AS "isChampion"`;

export async function getPublicFighters(): Promise<PublicFighter[]> {
  return query<PublicFighter>(`
    SELECT ${FIGHTER_COLUMNS}, r.name AS region, COALESCE(w.wins, 0) AS wins
    FROM fighters f
    LEFT JOIN regions r ON r.id = f.region_id
    LEFT JOIN (
      SELECT winner_fighter_id AS id, COUNT(*)::int AS wins
      FROM matches WHERE status = 'completed' GROUP BY 1
    ) w ON w.id = f.id
    WHERE f.is_active
    ORDER BY f.is_champion DESC, wins DESC, f.last_name, f.first_name
  `);
}

export interface PublicPhase {
  id: number;
  name: string;
  type: string;
  isCompleted: boolean;
  matches: number;
  played: number;
}

export interface PublicEditionDetail extends PublicEdition {
  standings: HomeRegion[];
  phases: PublicPhase[];
  results: HomeResult[];
  participants: PublicFighter[];
}

export async function getPublicEdition(id: number): Promise<PublicEditionDetail | null> {
  const row = await queryOne<EditionRow>(`${EDITION_SQL} AND ce.id = $1`, [id]);
  if (!row) return null;

  const matchesOfEdition = `
    FROM matches m
    JOIN sub_groups sg ON sg.id = m.sub_group_id
    JOIN phase_groups pg ON pg.id = sg.group_id
    JOIN phases p ON p.id = pg.phase_id AND p.edition_id = $1`;
  const fighterJson = (fighter: string, region: string) => `
    JSON_BUILD_OBJECT('id', ${fighter}.id, 'name', TRIM(CONCAT(${fighter}.first_name, ' ', ${fighter}.last_name)),
      'image', ${fighter}.profile_image, 'region', ${region}.name)`;

  const [standings, phases, results, participants] = await Promise.all([
    query<HomeRegion>(
      `SELECT r.id, r.name, r.flag_image AS flag, COALESCE(er.points, 0)::int AS points
       FROM edition_regions er JOIN regions r ON r.id = er.region_id
       WHERE er.edition_id = $1
       ORDER BY er.points DESC NULLS LAST, r.name`,
      [id],
    ),
    query<PublicPhase>(
      `SELECT p.id, p.name, p.phase_type AS type, COALESCE(p.is_completed, FALSE) AS "isCompleted",
         COUNT(m.id)::int AS matches,
         (COUNT(m.id) FILTER (WHERE m.status = 'completed'))::int AS played
       FROM phases p
       LEFT JOIN phase_groups pg ON pg.phase_id = p.id
       LEFT JOIN sub_groups sg ON sg.group_id = pg.id
       LEFT JOIN matches m ON m.sub_group_id = sg.id AND m.status <> 'cancelled'
       WHERE p.edition_id = $1
       GROUP BY p.id
       ORDER BY p.phase_order`,
      [id],
    ),
    query<HomeResult>(
      `SELECT m.id, m.match_date AS date, ${fighterJson("w", "wr")} AS winner, ${fighterJson("l", "lr")} AS loser
       ${matchesOfEdition}
       JOIN fighters w ON w.id = m.winner_fighter_id
       JOIN fighters l ON l.id = m.loser_fighter_id
       LEFT JOIN regions wr ON wr.id = w.region_id
       LEFT JOIN regions lr ON lr.id = l.region_id
       WHERE m.status = 'completed'
       ORDER BY m.match_date DESC, m.id DESC
       LIMIT 8`,
      [id],
    ),
    query<PublicFighter>(
      `SELECT ${FIGHTER_COLUMNS}, r.name AS region, COALESCE(v.wins, 0) AS wins
       FROM edition_fighters ef
       JOIN fighters f ON f.id = ef.fighter_id
       LEFT JOIN regions r ON r.id = COALESCE(ef.region_id, f.region_id)
       LEFT JOIN (
         SELECT m.winner_fighter_id AS id, COUNT(*)::int AS wins
         ${matchesOfEdition}
         WHERE m.status = 'completed' GROUP BY 1
       ) v ON v.id = f.id
       WHERE ef.edition_id = $1
       ORDER BY wins DESC, f.last_name, f.first_name`,
      [id],
    ),
  ]);

  return { ...toEdition(row), standings, phases, results, participants };
}

export interface MatchEdition {
  id: number;
  name: string;
  phases: { id: number; name: string }[];
}

/** Éditions qui ont des combats, avec leurs phases, pour filtrer la page des combats. */
export async function getMatchEditions(): Promise<MatchEdition[]> {
  return query<MatchEdition>(`
    SELECT ce.id, CONCAT(c.name, ' ', ce.edition_number, ' (', ce.year, ')') AS name,
      JSON_AGG(JSON_BUILD_OBJECT('id', p.id, 'name', p.name) ORDER BY p.phase_order) AS phases
    FROM competition_editions ce
    JOIN competitions c ON c.id = ce.competition_id AND c.is_active
    JOIN phases p ON p.edition_id = ce.id
    WHERE ce.is_active AND EXISTS (
      SELECT 1 FROM phase_groups pg
      JOIN sub_groups sg ON sg.group_id = pg.id
      JOIN matches m ON m.sub_group_id = sg.id
      WHERE pg.phase_id = p.id
    )
    GROUP BY ce.id, c.name
    ORDER BY ce.start_date DESC NULLS LAST
  `);
}


/** « Issaka Issaka – Aybo Hassan », pour le titre de la page d'un combat. */
export async function getMatchTitle(id: number): Promise<string | null> {
  const row = await queryOne<{ title: string }>(
    `SELECT CONCAT(TRIM(CONCAT(a.first_name, ' ', a.last_name)), ' – ', TRIM(CONCAT(b.first_name, ' ', b.last_name))) AS title
     FROM matches m JOIN fighters a ON a.id = m.fighter1_id JOIN fighters b ON b.id = m.fighter2_id
     WHERE m.id = $1`,
    [id],
  );
  return row?.title ?? null;
}

interface SitemapEntry {
  section: "articles" | "competitions" | "editions" | "fighters" | "regions" | "matches";
  key: string;
  updatedAt: string | null;
}

/** Toutes les fiches visibles du public, pour le plan du site. */
export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  const day = (column: string) => `TO_CHAR(${column}, 'YYYY-MM-DD') AS "updatedAt"`;
  return query<SitemapEntry>(`
    SELECT 'articles' AS section, slug AS key, ${day("updated_at")} FROM articles WHERE status = 'published'
    UNION ALL
    SELECT 'competitions', slug, ${day("updated_at")} FROM competitions WHERE is_active
    UNION ALL
    SELECT 'editions', ce.id::text, NULL
    FROM competition_editions ce JOIN competitions c ON c.id = ce.competition_id AND c.is_active
    WHERE ce.is_active
    UNION ALL
    SELECT 'regions', id::text, NULL FROM regions
    UNION ALL
    SELECT 'fighters', id::text, ${day("updated_at")} FROM fighters WHERE is_active
    UNION ALL
    SELECT 'matches', m.id::text, ${day("m.updated_at")}
    FROM matches m
    JOIN sub_groups sg ON sg.id = m.sub_group_id
    JOIN phase_groups pg ON pg.id = sg.group_id
    JOIN phases p ON p.id = pg.phase_id
    JOIN competition_editions ce ON ce.id = p.edition_id AND ce.is_active
    JOIN competitions c ON c.id = ce.competition_id AND c.is_active
    WHERE m.status = 'completed'
  `);
}
