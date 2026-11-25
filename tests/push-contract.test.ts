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

describe("PUSH_DISABLED", () => {
  it("n'envoie rien quand PUSH_DISABLED=true (site local branché sur la production)", async () => {
    const sent: unknown[] = [];
    mock.module("@/lib/push/firebase-admin", () => ({ default: { messaging: () => ({ send: async (m: unknown) => sent.push(m) }) } }));
    process.env.PUSH_DISABLED = "true";
    try {
      const { sendPushToCategory, sendPushToTopic } = await import("@/lib/push");
      const r = await sendPushToCategory("live", "Combat", "Test", { type: "match", matchId: 1 });
      await sendPushToTopic("global", "Test", "Test");
      expect(r).toMatchObject({ skipped: true });
      expect(sent.length).toBe(0);
    } finally {
      delete process.env.PUSH_DISABLED;
    }
  });
});
