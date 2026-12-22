// Utilisateurs actifs de l'app mobile. Nécessite une base PostgreSQL LOCALE.
import { afterAll, beforeAll, beforeEach, describe, expect, it, mock, setDefaultTimeout } from "bun:test";
import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { setTestActor } from "./helpers/mock-staff-session";

// Le premier accès à la base et le chargement des routes peuvent être lents
setDefaultTimeout(30_000);

const host = (() => { try { return new URL(process.env.DATABASE_URL ?? "").hostname; } catch { return ""; } })();
const isLocal = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host);

// after() n'existe que dans une vraie requête : on garde les tâches pour les attendre
let pending: Promise<unknown>[] = [];
const nextServer = await import("next/server");
mock.module("next/server", () => ({ ...nextServer, after: (fn: () => unknown) => void pending.push(Promise.resolve().then(fn)) }));

const { query, pool } = await import("@/lib/db/neon-client");
const { recordAppOpen, flushAppOpens, getUsageReport } = await import("@/lib/server/app-analytics");
const { addDays, isDay, niameyDay, presetPeriod } = await import("@/lib/analytics/periods");
const { cached } = await import("@/lib/server/redis");
// Chargées ici : le premier chargement de Firebase Admin est lent
const { POST } = await import("@/app/api/mobile/v1/analytics/open/route");
const { GET } = await import("@/app/api/analytics/report/route");

/** Redis minimal en mémoire : seulement les commandes utilisées. */
class FakeRedis {
  data = new Map<string, any>();
  calls = 0;
  down = false;
  private check() { this.calls++; if (this.down) throw new Error("ENOTFOUND"); }
  async set(k: string, v: any, o: any = {}) { this.check(); if (o.nx && this.data.has(k)) return null; this.data.set(k, v); return "OK"; }
  async get(k: string) { this.check(); return this.data.get(k) ?? null; }
  async del(k: string) { this.check(); return this.data.delete(k) ? 1 : 0; }
  async exists(k: string) { this.check(); return this.data.has(k) ? 1 : 0; }
  async hincrby(k: string, f: string, n: number) { this.check(); const h = this.data.get(k) ?? new Map(); h.set(f, (h.get(f) ?? 0) + n); this.data.set(k, h); return h.get(f); }
  async rename(a: string, b: string) { this.check(); if (!this.data.has(a)) throw new Error("no such key"); this.data.set(b, this.data.get(a)); this.data.delete(a); return "OK"; }
  async hscan(k: string, c: string, o: any) { this.check(); const all = [...(this.data.get(k) ?? new Map())]; const s = Number(c); const page = all.slice(s, s + o.count); const n = s + o.count; return [n >= all.length ? "0" : String(n), page.flat()]; }
  pipeline() {
    const ops: (() => Promise<any>)[] = [];
    const p: any = { exec: async () => { const r = []; for (const op of ops) r.push(await op()); return r; } };
    for (const m of ["hincrby", "set"]) p[m] = (...a: any[]) => { ops.push(() => (this as any)[m](...a)); return p; };
    return p;
  }
}

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const today = niameyDay();
const rows = () => query<any>("SELECT activity_date::text AS d, install_id AS id, platform, app_version AS v, country, is_logged_in AS l, opens FROM app_daily_activity ORDER BY 1, 2");
const useRedis = (redis: FakeRedis | undefined) => {
  (globalThis as any).__kokowa_redis_singleton = redis;
  (globalThis as any).__kokowa_redis_down_until = 0;
};
const seed = (day: string, ids: number[], opens = 1) =>
  query(
    `WITH i AS (SELECT unnest($2::uuid[]) id), n AS (INSERT INTO app_installs SELECT id, $1::date FROM i ON CONFLICT DO NOTHING)
     INSERT INTO app_daily_activity (activity_date, install_id, platform, opens) SELECT $1::date, id, 'android', $3 FROM i`,
    [day, ids.map(uuid), opens],
  );

describe("Périodes", () => {
  it("le jour change à minuit au Niger, pas en UTC", () => {
    expect(niameyDay(new Date("2026-12-22T22:59:59Z"))).toBe("2026-12-22");
    expect(niameyDay(new Date("2026-12-22T23:00:00Z"))).toBe("2026-12-23");
  });
  it("calcule les périodes proposées", () => {
    expect(presetPeriod("month", "2026-03-15")).toEqual({ from: "2026-03-01", to: "2026-03-15" });
    expect(presetPeriod("last-month", "2026-03-15")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(presetPeriod("last-month", "2026-01-10")).toEqual({ from: "2025-12-01", to: "2025-12-31" });
    expect(presetPeriod("7d", "2026-03-03")).toEqual({ from: "2026-02-25", to: "2026-03-03" });
  });
  it("refuse une date impossible", () => {
    expect(isDay("2026-02-30")).toBe(false);
    expect(isDay("2026-02-28")).toBe(true);
    expect(isDay("2026-13-01")).toBe(false);
  });
});

describe.skipIf(!isLocal)("Utilisateurs actifs", () => {
  beforeAll(async () => {
    await pool.query(readFileSync("database/migrations/018-app-analytics-rollback.sql", "utf8"));
    await pool.query(readFileSync("database/migrations/018-app-analytics.sql", "utf8"));
  });
  beforeEach(async () => {
    useRedis(undefined);
    pending = [];
    (globalThis as any).__kokowa_memory_cache.clear();
    await pool.query("TRUNCATE app_daily_activity, app_installs");
  });
  afterAll(async () => {
    useRedis(undefined);
    await pool.query("TRUNCATE app_daily_activity, app_installs");
  });

  it("sans Redis : une ligne par téléphone et par jour, ouvertures additionnées", async () => {
    await recordAppOpen({ installId: uuid(1), platform: "android", appVersion: "1.0.0", country: "NE" });
    await recordAppOpen({ installId: uuid(1), platform: "android", appVersion: "1.1.0", isLoggedIn: true });
    await recordAppOpen({ installId: uuid(2), platform: "ios" });
    expect(await rows()).toEqual([
      { d: today, id: uuid(1), platform: "android", v: "1.1.0", country: "NE", l: true, opens: 2 },
      { d: today, id: uuid(2), platform: "ios", v: null, country: null, l: false, opens: 1 },
    ]);
  });

  it("avec Redis : rien n'est écrit à chaque ouverture, tout arrive en un lot", async () => {
    const redis = new FakeRedis();
    useRedis(redis);
    redis.data.set("analytics:flush-due", 1); // écriture faite il y a moins d'une minute
    await Promise.all(Array.from({ length: 300 }, (_, i) => recordAppOpen({ installId: uuid(i % 100), platform: "android" })));
    expect(await rows()).toHaveLength(0);
    expect(redis.calls).toBe(600); // deux commandes par ouverture

    expect(await flushAppOpens()).toBe(100);
    const saved = await rows();
    expect(saved).toHaveLength(100);
    expect(saved.every((r) => r.opens === 3)).toBe(true);
    expect(await flushAppOpens()).toBe(0); // pas de double comptage
    expect((await rows()).every((r) => r.opens === 3)).toBe(true);
  });

  it("la première ouverture de la minute déclenche l'écriture", async () => {
    useRedis(new FakeRedis());
    await recordAppOpen({ installId: uuid(1), platform: "android" });
    expect(await rows()).toHaveLength(1);
  });

  it("Redis en panne : écriture directe, sans nouvel essai à chaque appel", async () => {
    const redis = new FakeRedis();
    redis.down = true;
    useRedis(redis);
    for (let i = 0; i < 5; i++) await recordAppOpen({ installId: uuid(i), platform: "android" });
    expect(await rows()).toHaveLength(5);
    expect(redis.calls).toBe(1);
  });

  it("base en panne pendant l'écriture : le lot est gardé puis repris", async () => {
    const redis = new FakeRedis();
    useRedis(redis);
    redis.data.set("analytics:flush-due", 1);
    await recordAppOpen({ installId: uuid(1), platform: "android" });
    await pool.query("ALTER TABLE app_daily_activity RENAME TO app_daily_activity_off");
    await expect(flushAppOpens()).rejects.toThrow();
    await pool.query("ALTER TABLE app_daily_activity_off RENAME TO app_daily_activity");
    await recordAppOpen({ installId: uuid(2), platform: "android" });
    expect(await flushAppOpens()).toBe(2);
    expect((await rows()).map((r) => r.opens)).toEqual([1, 1]);
  });

  it("deux serveurs n'écrivent pas le même lot deux fois", async () => {
    const redis = new FakeRedis();
    useRedis(redis);
    redis.data.set("analytics:flush-due", 1);
    await recordAppOpen({ installId: uuid(1), platform: "android" });
    await Promise.all([flushAppOpens(), flushAppOpens(), flushAppOpens()]);
    expect((await rows())[0].opens).toBe(1);
  });

  it("le rapport compte chaque personne une seule fois sur la période", async () => {
    await seed("2026-01-31", [1]);
    await seed("2026-02-01", [1, 2], 2);
    await seed("2026-02-03", [2, 3]);
    const r = await getUsageReport("2026-02-01", "2026-02-03");
    expect(r.current).toEqual({ users: 3, newUsers: 2, opens: 6, loggedInUsers: 0 });
    expect(r.previous).toEqual({ users: 1, newUsers: 1, opens: 1, loggedInUsers: 0 });
    expect(r.daily).toEqual([
      { date: "2026-02-01", users: 2, opens: 4, newUsers: 1 },
      { date: "2026-02-02", users: 0, opens: 0, newUsers: 0 },
      { date: "2026-02-03", users: 2, opens: 2, newUsers: 1 },
    ]);
    expect(r.platforms).toEqual([{ name: "android", users: 3 }]);
    expect(r.countries).toEqual([{ name: "", users: 3 }]);
    expect(r.now.installs).toBe(3);
  });

  it("actifs du jour, de 7 et de 30 jours", async () => {
    await seed(today, [1]);
    await seed(addDays(today, -6), [2]);
    await seed(addDays(today, -7), [3]);
    await seed(addDays(today, -29), [4]);
    await seed(addDays(today, -30), [5]);
    expect((await getUsageReport(today, today)).now).toEqual({ day: 1, week: 2, month: 4, installs: 5 });
  });

  it("cache : un seul calcul pour des demandes simultanées, erreur jamais gardée", async () => {
    let calls = 0;
    const load = async () => ++calls;
    expect(await Promise.all([cached("t:1", 60, load), cached("t:1", 60, load)])).toEqual([1, 1]);
    expect(await cached("t:1", 60, load)).toBe(1);
    await expect(cached("t:2", 60, async () => { throw new Error("x"); })).rejects.toThrow("x");
    expect(await cached("t:2", 60, load)).toBe(2);
  });

  const open = async (body: unknown, headers: Record<string, string> = {}) => {
    const res = await POST(
      new NextRequest("http://localhost/api/mobile/v1/analytics/open", {
        method: "POST",
        headers: { "x-app-id": "mobile-client", "content-type": "application/json", ...headers },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({}) },
    );
    await Promise.all(pending);
    return { status: res.status, body: await res.json() };
  };

  it("POST /v1/analytics/open enregistre l'ouverture", async () => {
    const res = await open({ installId: uuid(9), platform: "android" }, { "x-app-version": "2.3.1", "x-vercel-ip-country": "NE" });
    expect(res).toEqual({ status: 200, body: { data: { accepted: true } } });
    expect(await rows()).toEqual([{ d: today, id: uuid(9), platform: "android", v: "2.3.1", country: "NE", l: false, opens: 1 }]);
  });

  it("refuse un corps invalide et une app inconnue", async () => {
    expect((await open({ installId: "abc", platform: "android" })).status).toBe(400);
    expect((await open({ installId: uuid(1), platform: "windows" })).status).toBe(400);
    expect((await open({ installId: uuid(1), platform: "ios" }, { "x-app-id": "pirate" })).status).toBe(403);
    expect(await rows()).toHaveLength(0);
  });

  it("le rapport est réservé à l'équipe et vérifie la période", async () => {
    const get = async (qs: string) => (await GET(new NextRequest(`http://localhost/api/analytics/report?${qs}`))).status;
    const ok = "from=2026-02-01&to=2026-02-03";
    setTestActor(null);
    expect(await get(ok)).toBe(403); // 401 avec la vraie session
    setTestActor("user");
    expect(await get(ok)).toBe(403);
    setTestActor("editor");
    expect(await get(ok)).toBe(200);
    for (const bad of ["", "from=2026-02-03&to=2026-02-01", "from=2020-01-01&to=2026-01-01", `from=${today}&to=${addDays(today, 1)}`]) {
      expect(await get(bad)).toBe(400);
    }
    setTestActor("admin");
  });
});
