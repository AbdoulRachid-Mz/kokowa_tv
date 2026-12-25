import { getArticles } from "@/actions/articles";
import { getPublicTeam } from "@/actions/public-team";
import { query, queryOne } from "@/lib/db/neon-client";
import { CURRENT_EDITION_SQL, editionTimeline, type EditionTimeline } from "@/lib/editions/current";

export interface HomeEdition {
  id: number;
  number: number;
  year: number;
  competition: string;
  /** AAAA-MM-JJ */
  startDate: string | null;
  endDate: string | null;
  timeline: EditionTimeline;
}

export interface HomeRegion {
  id: number;
  name: string;
  flag: string | null;
  points: number;
}

export interface HomeFighter {
  id: number;
  name: string;
  image: string | null;
  region: string | null;
}

export interface HomeResult {
  id: number;
  date: string;
  winner: HomeFighter;
  loser: HomeFighter;
}

export interface HomeTopFighter extends HomeFighter {
  wins: number;
}

const FIGHTER_JSON = (fighter: string, region: string) => `
  JSON_BUILD_OBJECT(
    'id', ${fighter}.id,
    'name', TRIM(CONCAT(${fighter}.first_name, ' ', ${fighter}.last_name)),
    'image', ${fighter}.profile_image,
    'region', ${region}.name
  )`;

const EDITION_MATCHES = `
  FROM matches m
  JOIN sub_groups sg ON sg.id = m.sub_group_id
  JOIN phase_groups pg ON pg.id = sg.group_id
  JOIN phases p ON p.id = pg.phase_id AND p.edition_id = $1`;

async function getCurrentEdition(): Promise<HomeEdition | null> {
  const row = await queryOne<Omit<HomeEdition, "timeline"> & { live: boolean }>(`
    SELECT ce.id, ce.edition_number AS number, ce.year, c.name AS competition,
      TO_CHAR(ce.start_date, 'YYYY-MM-DD') AS "startDate",
      TO_CHAR(ce.end_date, 'YYYY-MM-DD') AS "endDate",
      EXISTS (
        SELECT 1 FROM matches m
        JOIN sub_groups sg ON sg.id = m.sub_group_id
        JOIN phase_groups pg ON pg.id = sg.group_id
        JOIN phases p ON p.id = pg.phase_id
        WHERE p.edition_id = ce.id AND m.status IN ('live', 'round_break', 'reclamation')
      ) AS live
    FROM competition_editions ce
    JOIN competitions c ON c.id = ce.competition_id
    WHERE ce.id = (${CURRENT_EDITION_SQL})
  `);
  if (!row) return null;
  const { live, ...edition } = row;
  return { ...edition, timeline: editionTimeline(edition.startDate, edition.endDate, live) };
}

/** Un bloc en panne disparaît ; le reste de l'accueil s'affiche. */
async function optional<T>(name: string, load: Promise<T[]>): Promise<T[]> {
  try {
    return await load;
  } catch (error) {
    console.error(`Accueil : bloc « ${name} » indisponible`, error);
    return [];
  }
}

/** Tout ce que montre l'accueil, en deux vagues de requêtes. */
export async function getHomeData() {
  const edition = await getCurrentEdition().catch((error) => {
    console.error("Accueil : édition en cours indisponible", error);
    return null;
  });
  const params = [edition?.id ?? 0];

  const [regions, results, fighters, articles, team] = await Promise.all([
    optional(
      "classement",
      query<HomeRegion>(
        `SELECT r.id, r.name, r.flag_image AS flag, COALESCE(er.points, 0)::int AS points
         FROM edition_regions er
         JOIN regions r ON r.id = er.region_id
         WHERE er.edition_id = $1
         ORDER BY er.points DESC NULLS LAST, r.name`,
        params,
      ),
    ),
    optional(
      "résultats",
      query<HomeResult>(
        `SELECT m.id, m.match_date AS date,
           ${FIGHTER_JSON("w", "wr")} AS winner,
           ${FIGHTER_JSON("l", "lr")} AS loser
         ${EDITION_MATCHES}
         JOIN fighters w ON w.id = m.winner_fighter_id
         JOIN fighters l ON l.id = m.loser_fighter_id
         LEFT JOIN regions wr ON wr.id = w.region_id
         LEFT JOIN regions lr ON lr.id = l.region_id
         WHERE m.status = 'completed'
         ORDER BY m.match_date DESC, m.id DESC
         LIMIT 8`,
        params,
      ),
    ),
    optional(
      "lutteurs",
      query<HomeTopFighter>(
        `SELECT f.id, TRIM(CONCAT(f.first_name, ' ', f.last_name)) AS name,
           f.profile_image AS image, r.name AS region, COUNT(*)::int AS wins
         ${EDITION_MATCHES}
         JOIN fighters f ON f.id = m.winner_fighter_id AND f.is_active
         LEFT JOIN regions r ON r.id = f.region_id
         WHERE m.status = 'completed'
         GROUP BY f.id, r.name
         ORDER BY wins DESC, (f.profile_image IS NOT NULL) DESC, f.last_name
         LIMIT 8`,
        params,
      ),
    ),
    optional(
      "actualités",
      getArticles({ status: "published", limit: 3, with_author: false, with_media: false }).then((r) => r.data),
    ),
    optional("équipe", getPublicTeam()),
  ]);

  return { edition, regions, results, fighters, articles, team };
}

export type HomeData = Awaited<ReturnType<typeof getHomeData>>;
