// lib/editions/current.ts
// Quelle édition est « en cours », et dans quel état elle est, vu du Niger.
//
// L'accueil de l'app affiche l'édition en cours. Avant, c'était simplement la
// dernière édition créée : une édition de test créée après le vrai tournoi
// passait devant lui. La règle est maintenant, parmi les éditions actives :
//   1. une édition avec un combat en cours (direct, pause, réclamation) ;
//   2. sinon, une édition dont les dates contiennent aujourd'hui ;
//   3. sinon, la prochaine à venir (la plus proche) ;
//   4. sinon, la dernière terminée.

/** Fuseau du Niger (UTC+1, sans heure d'été). */
export const NIGER_TZ = "Africa/Niamey";

export type EditionTimeline = "live" | "ongoing" | "upcoming" | "finished" | "unknown";

/** Date du jour au Niger, au format AAAA-MM-JJ. */
export function nigerToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: NIGER_TZ }).format(now);
}

/** AAAA-MM-JJ d'une date PostgreSQL (DATE lue en Date ou en chaîne), ou null. */
function day(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  const s = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
}

/** État d'une édition aujourd'hui : en direct, en cours, à venir, terminée. */
export function editionTimeline(
  startDate: unknown,
  endDate: unknown,
  hasActiveMatch: boolean,
  now: Date = new Date(),
): EditionTimeline {
  if (hasActiveMatch) return "live";
  const start = day(startDate);
  const end = day(endDate) ?? start;
  if (!start) return "unknown";
  const today = nigerToday(now);
  if (today < start) return "upcoming";
  if (end && today > end) return "finished";
  return "ongoing";
}

/** Requête SQL : identifiant de l'édition à afficher à l'accueil (règle ci-dessus). */
export const CURRENT_EDITION_SQL = `
  WITH today AS (SELECT (NOW() AT TIME ZONE '${NIGER_TZ}')::date AS d)
  SELECT ce.id
  FROM competition_editions ce, today
  WHERE ce.is_active = TRUE
  ORDER BY
    -- 1. un combat en cours dans l'édition
    EXISTS (
      SELECT 1
      FROM matches m
      JOIN sub_groups sg ON sg.id = m.sub_group_id
      JOIN phase_groups pg ON pg.id = sg.group_id
      JOIN phases p ON p.id = pg.phase_id
      WHERE p.edition_id = ce.id
        AND m.is_active = TRUE
        AND m.status IN ('live', 'round_break', 'reclamation')
    ) DESC,
    -- 2. aujourd'hui entre le début et la fin
    (ce.start_date IS NOT NULL
      AND ce.start_date <= today.d
      AND COALESCE(ce.end_date, ce.start_date) >= today.d) DESC,
    -- 3. à venir avant terminée, la plus proche d'abord
    (ce.start_date > today.d) DESC,
    CASE WHEN ce.start_date > today.d THEN ce.start_date END ASC,
    -- 4. sinon la dernière terminée
    COALESCE(ce.end_date, ce.start_date) DESC NULLS LAST,
    ce.created_at DESC
  LIMIT 1
`;
