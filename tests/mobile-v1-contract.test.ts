// Tests de contrat de l'API mobile v1.
// Les requêtes SQL (actions/mobile/*) sont remplacées par de vraies réponses
// enregistrées (tests/fixtures/mobile-legacy, données personnelles anonymisées) :
// on vérifie que chaque route v1 les transforme en réponse conforme au contrat.
import { describe, it, expect, mock } from "bun:test";
import { NextRequest } from "next/server";
import * as C from "@/lib/contracts/mobile";

const fixture = (name: string) => require(`./fixtures/mobile-legacy/${name}.json`);

mock.module("@/actions/mobile/editions", () => ({
  getMobileLatestEdition: async () => fixture("editions"),
  getMobileEditionById: async (id: number) =>
    id === 29 ? fixture("editions_29") : { success: false, error: { code: 404, message: "Édition non trouvée" } },
}));
mock.module("@/actions/mobile/getEditionRegions", () => ({
  getMobileEditionRegions: async () => fixture("editions_29_regions"),
}));
mock.module("@/actions/mobile/matches", () => ({
  getMobileMatchById: async () => fixture("matches_457"),
  getMobileMatchesBySubGroup: async () => fixture("matches_sub_group_id_188"),
}));
mock.module("@/actions/mobile/fighters", () => ({
  getMobileFighters: async () => fixture("fighters_limit_2"),
  getMobileFighterById: async () => fixture("fighters_91"),
  getMobileFighterMatches: async () => fixture("fighters_91_matches_limit_2"),
}));
mock.module("@/actions/mobile/regions", () => ({
  getMobileRegions: async () => fixture("regions"),
  getMobileRegionById2: async () => fixture("regions_1"),
  getRegionMatches: async () => fixture("regions_1_matches_limit_2"),
}));
mock.module("@/actions/mobile/competitions", () => ({
  getMobileCompetitions: async () => fixture("competitions"),
  getMobileCompetitionById: async () => ({ success: false, error: { code: 404, message: "Compétition non trouvée" } }),
}));
mock.module("@/actions/mobile/achievements", () => ({
  getMobileAchievements: async () => fixture("achievements_editionId_29"),
}));
mock.module("@/actions/mobile/articles", () => ({
  getArticles: async () => fixture("articles_limit_2"),
  getArticleById: async () => ({ success: true, data: { article: fixture("articles_limit_2").data.articles[0] } }),
}));
mock.module("@/actions/mobile/advertisements", () => ({
  getMobileAdvertisements: async () => fixture("pubs"),
  getMobileAdvertisementById: async () => ({ success: true, data: { advertisement: fixture("pubs").data.advertisements[0] } }),
}));
mock.module("@/actions/mobile/transfers", () => ({ getMobileTransfers: async () => fixture("transfers_limit_2") }));
mock.module("@/actions/mobile/teams", () => ({ getMobileTeamMembers: async () => fixture("teams") }));
mock.module("@/actions/mobile/referees", () => ({
  getMobileReferees: async () => fixture("referees_limit_2"),
  getMobileRefereeById: async () => ({ success: true, data: { referee: fixture("referees_limit_2").data.referees[0] } }),
}));
mock.module("@/actions/mobile/messages", () => ({
  getMobileMessages: async () => fixture("messages_entityType_article_entityId_1_limit_2"),
  createMobileMessage: async () => ({ success: true, data: {} }),
}));
mock.module("@/actions/mobile/interactions", () => ({
  getMobileInteractions: async () => ({ success: true, data: { interactions: [] } }),
  createMobileInteraction: async () => ({ success: true, data: {} }),
}));
mock.module("@/actions/mobile/app-settings", () => ({
  // La base ne renvoie que les réglages publics (filtre is_public) : on le vérifie.
  getAppSettings: async (filters: any) =>
    fixture("settings").data.filter((r: any) => (filters?.is_public ? r.is_public : true)),
}));
mock.module("@/actions/users", () => ({ getUserIdFromAuthId: async () => undefined }));

const call = async (path: string, routeModule: string, params: Record<string, string> = {}) => {
  const mod = await import(`@/app/api/mobile/v1/${routeModule}/route`);
  const req = new NextRequest(`http://localhost:3000/api/mobile/v1/${path}`, {
    headers: { "x-app-id": "mobile-client" },
  });
  const res: Response = await mod.GET(req, { params: Promise.resolve(params) });
  const body = res.status === 304 ? null : await res.json();
  // DUMP_V1_FIXTURES=<dossier> : enregistre les réponses v1 (fixtures des tests de l'app Flutter)
  const dumpDir = process.env.DUMP_V1_FIXTURES;
  if (dumpDir && res.status === 200) {
    const { writeFileSync, mkdirSync } = await import("node:fs");
    mkdirSync(dumpDir, { recursive: true });
    const name = path.split("?")[0].replace(/\//g, "_");
    writeFileSync(`${dumpDir}/${name}.json`, JSON.stringify(body, null, 1));
  }
  return { status: res.status, body, headers: res.headers };
};

const cases: Array<[string, string, Record<string, string>, any]> = [
  ["editions/latest", "editions/latest", {}, C.Edition],
  ["editions/29", "editions/[editionId]", { editionId: "29" }, C.Edition],
  ["editions/29/standings", "editions/[editionId]/standings", { editionId: "29" }, C.EditionStandings],
  ["sub-groups/188/matches", "sub-groups/[subGroupId]/matches", { subGroupId: "188" }, C.SubGroupBoard],
  ["matches/457", "matches/[matchId]", { matchId: "457" }, C.Match],
  ["fighters", "fighters", {}, C.FighterSummary.array()],
  ["fighters/91", "fighters/[fighterId]", { fighterId: "91" }, C.Fighter],
  ["fighters/91/matches", "fighters/[fighterId]/matches", { fighterId: "91" }, C.Match.array()],
  ["regions", "regions", {}, C.RegionSummary.array()],
  ["regions/1", "regions/[regionId]", { regionId: "1" }, C.Region],
  ["regions/1/matches", "regions/[regionId]/matches", { regionId: "1" }, C.Match.array()],
  ["competitions", "competitions", {}, C.Competition.array()],
  ["achievements?editionId=29", "achievements", {}, C.Achievements],
  ["articles", "articles", {}, C.Article.array()],
  ["articles/2", "articles/[articleId]", { articleId: "2" }, C.Article],
  ["ads", "ads", {}, C.Advertisement.array()],
  ["ads/4", "ads/[adId]", { adId: "4" }, C.Advertisement],
  ["transfers", "transfers", {}, C.Transfer.array()],
  ["team", "team", {}, C.TeamMember.array()],
  ["referees", "referees", {}, C.Referee.array()],
  ["referees/5", "referees/[refereeId]", { refereeId: "5" }, C.Referee],
  ["messages?entityType=article&entityId=1", "messages", {}, C.Message.array()],
  ["settings", "settings", {}, C.AppSettings],
];

describe("API mobile v1 — chaque route respecte son contrat", () => {
  for (const [path, mod, params, schema] of cases) {
    it(`GET /v1/${path}`, async () => {
      const { status, body } = await call(path, mod, params);
      expect(status).toBe(200);
      expect(body.error).toBeUndefined();
      expect(schema.safeParse(body.data).success).toBe(true);
      if (Array.isArray(body.data)) {
        // Toute liste paginée expose la même méta
        if (body.meta?.page !== undefined) expect(C.PageMeta.safeParse(body.meta).success).toBe(true);
      }
    });
  }
});

describe("API mobile v1 — règles du contrat", () => {
  it("les compteurs sont des nombres, jamais du texte", async () => {
    const { body } = await call("fighters", "fighters");
    for (const f of body.data) if (f.likes != null) expect(typeof f.likes).toBe("number");
  });

  it("l'équipe n'expose ni e-mail ni téléphone, et ses clés sont en camelCase", async () => {
    const { body } = await call("team", "team");
    const json = JSON.stringify(body);
    expect(json).not.toContain("email");
    expect(json).not.toContain("phone");
    expect(json).not.toMatch(/"[a-z]+_[a-z_]+":/);
  });

  it("les réglages ne contiennent que les valeurs publiques, typées", async () => {
    const { body } = await call("settings", "settings");
    expect(body.data.isUnderMaintenance).toBe(false);
    expect(body.data.testMode).toBeUndefined(); // réglage privé
    expect(body.data.pointsPerWin).toBeUndefined(); // réglage privé
  });

  it("une ressource absente renvoie un code d'erreur stable", async () => {
    const { status, body } = await call("editions/999", "editions/[editionId]", { editionId: "999" });
    expect(status).toBe(404);
    expect(body.error.code).toBe("EDITION_NOT_FOUND");
    const comp = await call("competitions/1", "competitions/[competitionId]", { competitionId: "1" });
    expect(comp.body.error.code).toBe("COMPETITION_NOT_FOUND");
  });

  it("un combat en cours n'est jamais mis en cache", async () => {
    const { headers, body } = await call("matches/457", "matches/[matchId]", { matchId: "457" });
    expect(["live", "round_break", "reclamation"]).toContain(body.data.status);
    expect(headers.get("cache-control")).toBe("no-store");
  });

  it("publier un message exige un jeton", async () => {
    const mod = await import("@/app/api/mobile/v1/messages/route");
    const req = new NextRequest("http://localhost:3000/api/mobile/v1/messages", {
      method: "POST",
      headers: { "x-app-id": "mobile-client", "content-type": "application/json" },
      body: JSON.stringify({ entityType: "article", entityId: 1, content: "Bravo", authId: "usurpation" }),
    });
    const res: Response = await mod.POST(req, { params: Promise.resolve({}) });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHORIZED");
  });
});

describe("Documentation OpenAPI", () => {
  it("décrit chaque route v1 et se génère sans erreur", async () => {
    const { buildMobileOpenApi } = await import("@/lib/contracts/openapi");
    const doc = buildMobileOpenApi();
    expect(doc.openapi).toBe("3.1.0");
    expect(Object.keys(doc.paths).length).toBeGreaterThanOrEqual(25);
    expect((doc.paths["/messages"] as any).post.security).toEqual([{ firebase: [] }]);
  });
});
