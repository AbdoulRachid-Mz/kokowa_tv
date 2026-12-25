// Statistiques, réglages, équipe : aucune valeur du navigateur dans le SQL, accès limité.
// La base est simulée : ce test ne se connecte à rien.
import { setTestActor } from "./helpers/mock-staff-session";
import { beforeEach, describe, expect, it, mock } from "bun:test";
import { NextRequest } from "next/server";

const calls: { sql: string; params: unknown[] }[] = [];
const record = (rows: unknown) => async (sql: string, params: unknown[] = []) => {
  calls.push({ sql, params });
  return rows;
};
mock.module("@/lib/db/neon-client", () => ({ query: record([]), queryOne: record(null), pool: {} }));
mock.module("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));

const stats = await import("@/actions/stats");
const settings = await import("@/actions/app-settings");
const teams = await import("@/actions/teams");
const statsRoute = await import("@/app/api/stats/route");
const settingsRoute = await import("@/app/api/app-settings/route");

const refusal = (promise: Promise<unknown>) => promise.then(() => "autorisé", (e: Error) => e.name);
const get = (path: string) => new NextRequest(`http://localhost${path}`);

describe("Statistiques et réglages", () => {
  beforeEach(() => {
    calls.length = 0;
    setTestActor(null);
  });

  it("date piégée : refusée avant toute requête, sur chaque entité filtrable", async () => {
    setTestActor("admin");
    const attack = encodeURIComponent("2026-01-01'; SELECT 1 --");
    for (const entity of ["competitions", "fighters", "matches", "transfers", "media"]) {
      for (const key of ["date_from", "date_to"]) {
        const response = await statsRoute.GET(get(`/api/stats?entity=${entity}&${key}=${attack}`));
        expect(response.status).toBe(400);
      }
    }
    expect(calls).toEqual([]);
  });

  it("nombres piégés (appel direct de l'action) : refusés", async () => {
    for (const key of ["region_id", "competition_id", "edition_id", "year", "month"]) {
      expect(await refusal(stats.getStats({ entity: "competitions", [key]: "1 OR 1=1" as any }))).toBe("Error");
    }
    expect(calls).toEqual([]);
  });

  it("filtres valides : transmis en paramètres, un seul WHERE", async () => {
    setTestActor("admin");
    for (const [entity, statId] of [["matches", "results"], ["transfers", "timeline"], ["fighters", "summary"]]) {
      calls.length = 0;
      await stats.getStats({ entity, statId, date_from: "2026-01-31", year: 2026 });
      const { sql, params } = calls[0];
      expect(params).toEqual(["2026-01-31", 2026]);
      expect(sql).not.toContain("2026");
      expect(sql.match(/^\s*WHERE\b/gm)?.length).toBe(1);
    }
  });

  it("anonyme : seules les statistiques du site public sont lisibles", async () => {
    for (const entity of ["competitions", "editions"]) expect(await refusal(stats.getStats({ entity }))).toBe("autorisé");
    for (const entity of [undefined, "global", "recent", "fighters", "matches", "transfers", "media", "regions"]) {
      expect(await refusal(stats.getStats({ entity }))).toBe("ActionAuthError");
    }
  });

  it("réglages : le public ne lit que les réglages publics, la liste complète est réservée à l'équipe", async () => {
    await settings.getAllAppSettings();
    expect(calls[0].sql).toContain("is_public = true");
    expect(await refusal(settings.getAppSettings({}))).toBe("ActionAuthError");
    expect((await settingsRoute.GET(get("/api/app-settings"))).status).toBe(403);
    expect(Object.keys(settings)).not.toContain("getAppSettingByKey");
    setTestActor("editor");
    expect(await refusal(settings.getAppSettings({}))).toBe("autorisé");
  });

  it("équipe : un nom de colonne piégé n'atteint jamais le SQL", async () => {
    setTestActor("editor");
    const trap = "bio = (SELECT password_hash FROM users LIMIT 1), quote";
    await teams.updateTeamMember(1, { first_name: "Ali", [trap]: "x" } as any);
    await teams.updateTeamAchievement(1, { title: "T", [trap]: "x" } as any);
    expect(calls.length).toBe(2);
    for (const { sql } of calls) expect(sql).not.toContain("password_hash");
    expect(calls[0].params).toEqual([1, "Ali"]);
    expect(await refusal(teams.updateTeamMember(1, { [trap]: "x" } as any))).toBe("Error");
  });
});
