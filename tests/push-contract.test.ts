import { describe, it, expect, mock } from "bun:test";

mock.module("@/lib/firebase-admin", () => ({ default: { messaging: () => ({ send: async () => "ok" }) } }));
mock.module("@/lib/push/firebase-admin", () => ({ default: { messaging: () => ({ send: async () => "ok" }) } }));

describe("Notifications — format des données", () => {
  it("chaque cible donne { type, id, route } et garde les anciennes clés", async () => {
    const { pushData } = await import("@/lib/push");
    expect(pushData({ type: "match", matchId: 457 })).toEqual({
      type: "match",
      id: "457",
      route: "match/457",
      matchId: "457",
    });
    const live = pushData({ type: "live", editionId: 30, url: "https://youtube.com/live/x" });
    expect(live).toMatchObject({ type: "live", id: "30", route: "edition/30/live", url: "https://youtube.com/live/x" });
    expect(pushData({ type: "article", articleId: 2 }).route).toBe("article/2");
  });

  it("toutes les valeurs sont des chaînes (exigence FCM)", async () => {
    const { pushData } = await import("@/lib/push");
    for (const v of Object.values(pushData({ type: "edition", editionId: 29 }))) expect(typeof v).toBe("string");
  });
});
