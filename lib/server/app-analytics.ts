// lib/server/app-analytics.ts
// Utilisateurs actifs de l'application mobile (voir docs/API_MOBILE.md, « Mesure d'usage »).
//
// Écriture : chaque ouverture incrémente un compteur dans Redis ; au plus une fois
// par minute, le lot accumulé est écrit en base en une seule requête. Sans Redis,
// l'ouverture est écrite directement (une petite requête).
// Lecture : une ligne par appareil et par jour, rapports gardés en cache.

import { randomUUID } from "node:crypto";
import { query } from "@/lib/db/neon-client";
import { addDays, LIVE_REFRESH_S, niameyDay, periodDays, type UsageReport } from "@/lib/analytics/periods";
import { cached, isRedisReady, withRedis } from "./redis";

const BUFFER = "analytics:buffer";
const FLUSHING = "analytics:flushing";
const FLUSH_DUE = "analytics:flush-due";
const FLUSH_LOCK = "analytics:flush-lock";

/** Délai minimal entre deux écritures en base. */
const FLUSH_INTERVAL_S = 60;
const LOCK_S = 60;
const SCAN_COUNT = 1000;
const INSERT_BATCH = 1000;

export interface AppOpen {
  installId: string;
  platform: "android" | "ios" | "other";
  appVersion?: string;
  country?: string;
  isLoggedIn?: boolean;
}

interface Row {
  day: string;
  installId: string;
  platform: string;
  appVersion: string | null;
  country: string | null;
  isLoggedIn: boolean;
  opens: number;
}

/** Enregistre une ouverture. Ne lève jamais d'erreur : la mesure ne doit rien casser. */
export async function recordAppOpen(open: AppOpen): Promise<void> {
  const row: Row = {
    day: niameyDay(),
    installId: open.installId.toLowerCase(),
    platform: open.platform,
    appVersion: open.appVersion || null,
    country: open.country || null,
    isLoggedIn: open.isLoggedIn ?? false,
    opens: 1,
  };

  try {
    if (isRedisReady()) {
      let flushDue = false;
      let buffered = false;
      try {
        const [, due] = await withRedis((redis) =>
          redis
            .pipeline()
            .hincrby(BUFFER, encodeField(row), 1)
            .set(FLUSH_DUE, 1, { nx: true, ex: FLUSH_INTERVAL_S })
            .exec<[number, "OK" | null]>(),
        );
        buffered = true;
        flushDue = due === "OK";
      } catch {
        // Redis indisponible : écriture directe ci-dessous
      }
      if (buffered) {
        if (flushDue) await flushAppOpens();
        return;
      }
    }
    await saveRows([row]);
  } catch (error) {
    console.error("[analytics] ouverture non enregistrée :", (error as Error)?.message);
  }
}

/**
 * Vide le tampon Redis dans la base. Le tampon est d'abord renommé : les ouvertures
 * reçues pendant l'écriture vont dans un nouveau tampon. Si l'écriture échoue, le lot
 * renommé reste dans Redis et sera repris au passage suivant.
 */
export async function flushAppOpens(): Promise<number> {
  if (!isRedisReady()) return 0;
  const token = randomUUID();
  const locked = await withRedis((r) => r.set(FLUSH_LOCK, token, { nx: true, ex: LOCK_S }));
  if (locked !== "OK") return 0; // un autre serveur s'en occupe

  try {
    let written = await writeFlushingBatch(); // lot resté d'un échec précédent
    const hasBuffer = await withRedis((r) => r.exists(BUFFER));
    if (hasBuffer) {
      await withRedis((r) => r.rename(BUFFER, FLUSHING));
      written += await writeFlushingBatch();
    }
    return written;
  } finally {
    await withRedis(async (r) => {
      if ((await r.get<string>(FLUSH_LOCK)) === token) await r.del(FLUSH_LOCK);
    }).catch(() => {});
  }
}

async function writeFlushingBatch(): Promise<number> {
  const fields = new Map<string, number>();
  let cursor = "0";
  do {
    const [next, page] = await withRedis(
      (r) => r.hscan(FLUSHING, cursor, { count: SCAN_COUNT }) as Promise<[string | number, (string | number)[]]>,
      2000,
    );
    for (let i = 0; i < page.length; i += 2) fields.set(String(page[i]), Number(page[i + 1]));
    cursor = String(next);
  } while (cursor !== "0");
  if (fields.size === 0) return 0;

  const rows = [...fields].flatMap(([field, opens]) => decodeField(field, opens) ?? []);
  await saveRows(rows);
  await withRedis((r) => r.del(FLUSHING), 2000);
  return rows.length;
}

const SEPARATOR = "|";

function encodeField(row: Row): string {
  return [row.day, row.installId, row.platform, row.appVersion ?? "", row.country ?? "", row.isLoggedIn ? 1 : 0].join(
    SEPARATOR,
  );
}

function decodeField(field: string, opens: number): Row | null {
  const [day, installId, platform, appVersion, country, loggedIn] = field.split(SEPARATOR);
  if (!day || !installId || !platform || !(opens > 0)) return null;
  return {
    day,
    installId,
    platform,
    appVersion: appVersion || null,
    country: country || null,
    isLoggedIn: loggedIn === "1",
    opens,
  };
}

/** Écrit des ouvertures : une ligne par appareil et par jour, compteurs additionnés. */
async function saveRows(input: Row[]): Promise<void> {
  // Un appareil peut apparaître plusieurs fois (connexion ou mise à jour dans la minute)
  const merged = new Map<string, Row>();
  for (const row of input) {
    const key = `${row.day}|${row.installId}`;
    const known = merged.get(key);
    if (!known) {
      merged.set(key, { ...row });
      continue;
    }
    known.opens += row.opens;
    known.isLoggedIn ||= row.isLoggedIn;
    known.appVersion = row.appVersion ?? known.appVersion;
    known.country = row.country ?? known.country;
  }
  // Ordre fixe : deux écritures simultanées ne peuvent pas se bloquer mutuellement
  const rows = [...merged.keys()].sort().map((key) => merged.get(key)!);

  for (let i = 0; i < rows.length; i += INSERT_BATCH) {
    const batch = rows.slice(i, i + INSERT_BATCH);
    await query(
      `WITH incoming AS (
         SELECT * FROM unnest($1::date[], $2::uuid[], $3::text[], $4::text[], $5::text[], $6::boolean[], $7::int[])
           AS t(activity_date, install_id, platform, app_version, country, is_logged_in, opens)
       ), installs AS (
         INSERT INTO app_installs (install_id, first_date)
         SELECT install_id, MIN(activity_date) FROM incoming GROUP BY install_id ORDER BY install_id
         ON CONFLICT (install_id) DO NOTHING
       )
       INSERT INTO app_daily_activity AS a
         (activity_date, install_id, platform, app_version, country, is_logged_in, opens)
       SELECT * FROM incoming
       ON CONFLICT (activity_date, install_id) DO UPDATE SET
         opens = a.opens + EXCLUDED.opens,
         app_version = COALESCE(EXCLUDED.app_version, a.app_version),
         country = COALESCE(EXCLUDED.country, a.country),
         is_logged_in = a.is_logged_in OR EXCLUDED.is_logged_in`,
      [
        batch.map((r) => r.day),
        batch.map((r) => r.installId),
        batch.map((r) => r.platform),
        batch.map((r) => r.appVersion),
        batch.map((r) => r.country),
        batch.map((r) => r.isLoggedIn),
        batch.map((r) => r.opens),
      ],
    );
  }
}

// ─── Rapport ────────────────────────────────────────────────────────────────

/** Rapport d'une période : quelques secondes de cache si elle contient aujourd'hui, sinon 1 h. */
export function getUsageReport(from: string, to: string): Promise<UsageReport> {
  const today = niameyDay();
  // « now » dépend du jour courant : il fait partie de la clé
  return cached(`analytics:report:${today}:${from}:${to}`, to >= today ? LIVE_REFRESH_S : 3600, async () => {
    // Le rapport tient compte des dernières ouvertures encore dans Redis
    await flushAppOpens().catch(() => 0);
    return buildReport(from, to, today);
  });
}

async function buildReport(from: string, to: string, today: string): Promise<UsageReport> {
  const days = periodDays(from, to);
  const previousFrom = addDays(from, -days);
  const previousTo = addDays(from, -1);

  const [totals, now, daily, newDaily, breakdowns] = await Promise.all([
    query<any>(
      `SELECT (activity_date >= $2::date) AS is_current,
              COUNT(DISTINCT install_id)::int AS users,
              COALESCE(SUM(opens), 0)::int AS opens,
              (COUNT(DISTINCT install_id) FILTER (WHERE is_logged_in))::int AS logged_in
       FROM app_daily_activity WHERE activity_date BETWEEN $1::date AND $3::date
       GROUP BY 1`,
      [previousFrom, from, to],
    ),
    query<any>(
      `SELECT (COUNT(DISTINCT install_id) FILTER (WHERE activity_date = $1::date))::int AS day,
              (COUNT(DISTINCT install_id) FILTER (WHERE activity_date > $1::date - 7))::int AS week,
              COUNT(DISTINCT install_id)::int AS month,
              (SELECT COUNT(*)::int FROM app_installs) AS installs
       FROM app_daily_activity WHERE activity_date > $1::date - 30 AND activity_date <= $1::date`,
      [today],
    ),
    query<any>(
      `SELECT activity_date::text AS date, COUNT(*)::int AS users, SUM(opens)::int AS opens
       FROM app_daily_activity WHERE activity_date BETWEEN $1::date AND $2::date GROUP BY 1`,
      [from, to],
    ),
    query<any>(
      `SELECT first_date::text AS date, COUNT(*)::int AS users
       FROM app_installs WHERE first_date BETWEEN $1::date AND $2::date GROUP BY 1`,
      [previousFrom, to],
    ),
    // Chaque appareil compte une fois, avec sa dernière valeur connue de la période
    query<any>(
      `WITH latest AS (
         SELECT DISTINCT ON (install_id) platform, app_version, country
         FROM app_daily_activity WHERE activity_date BETWEEN $1::date AND $2::date
         ORDER BY install_id, activity_date DESC
       )
       SELECT CASE WHEN GROUPING(platform) = 0 THEN 'platform'
                   WHEN GROUPING(app_version) = 0 THEN 'version' ELSE 'country' END AS kind,
              COALESCE(platform, app_version, country) AS name, COUNT(*)::int AS users
       FROM latest GROUP BY GROUPING SETS ((platform), (app_version), (country))
       ORDER BY users DESC, name`,
      [from, to],
    ),
  ]);

  const newByDay = new Map<string, number>(newDaily.map((r) => [r.date, r.users]));
  const usageByDay = new Map(daily.map((r) => [r.date, r]));
  const newBetween = (a: string, b: string) =>
    newDaily.reduce((sum, r) => (r.date >= a && r.date <= b ? sum + r.users : sum), 0);
  const period = (isCurrent: boolean, a: string, b: string) => {
    const row = totals.find((r) => r.is_current === isCurrent);
    return {
      users: row?.users ?? 0,
      newUsers: newBetween(a, b),
      opens: row?.opens ?? 0,
      loggedInUsers: row?.logged_in ?? 0,
    };
  };
  const breakdown = (kind: string) =>
    breakdowns.filter((r) => r.kind === kind).map((r) => ({ name: r.name ?? "", users: r.users }));

  return {
    from,
    to,
    current: period(true, from, to),
    previous: period(false, previousFrom, previousTo),
    now: now[0],
    daily: Array.from({ length: days }, (_, i) => {
      const date = addDays(from, i);
      const usage = usageByDay.get(date);
      return { date, users: usage?.users ?? 0, opens: usage?.opens ?? 0, newUsers: newByDay.get(date) ?? 0 };
    }),
    platforms: breakdown("platform"),
    versions: breakdown("version"),
    countries: breakdown("country"),
    generatedAt: new Date().toISOString(),
  };
}
