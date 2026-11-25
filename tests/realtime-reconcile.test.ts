import { describe, it, expect, mock } from "bun:test";

// État Firebase simulé : le combat 58 est « en pause » et le 460 « en direct »
// dans RTDB, alors que la base les dit terminés ; le 12 est réellement en direct.
const rtdb: Record<string, any> = {
  editions: {
    "29": {
      liveMatch: { matchId: 460, subGroupId: 7 },
      subGroups: {
        "7": { matches: { "58": { status: "round_break" }, "460": { status: "live" }, "61": { status: "completed" } } },
      },
    },
    "30": {
      liveMatch: { matchId: 12, subGroupId: 9 },
      subGroups: { "9": { matches: { "12": { status: "live" } } } },
    },
  },
};
const writes: Array<{ path: string; op: string; value?: unknown }> = [];
const synced: number[] = [];

mock.module("@/lib/realtime/rtdb-admin", () => ({
  getAdminRTDB: () => ({
    ref: (path: string) => ({
      once: async () => ({ val: () => (path === "editions" ? rtdb.editions : null) }),
      set: async (value: unknown) => writes.push({ path, op: "set", value }),
      remove: async () => writes.push({ path, op: "remove" }),
    }),
  }),
}));
mock.module("@/lib/db/neon-client", () => ({
  query: async () => [
    { id: 58, status: "completed" },
    { id: 460, status: "completed" },
    { id: 12, status: "live" },
  ],
}));
mock.module("@/lib/realtime/rtdb-sync", () => ({
  syncMatchRealtime: async (id: number) => {
    synced.push(id);
  },
}));

describe("Réconciliation Firebase <-> base", () => {
  it("corrige les combats figés et le pointeur « en cours », sans toucher au vrai direct", async () => {
    const { reconcileRealtime } = await import("@/lib/realtime/reconcile");
    const report = await reconcileRealtime();

    expect(report.checkedMatches).toBe(3); // 58, 460 et 12 (le 61 est terminé)
    expect(report.fixedMatches.map((f) => f.matchId).sort((a, b) => a - b)).toEqual([58, 460]);
    expect(synced.sort((a, b) => a - b)).toEqual([58, 460]); // réécrits depuis la base
    expect(report.clearedLivePointers).toEqual([29]); // l'édition 30 garde son direct
    expect(writes).toContainEqual({ path: "editions/29/liveMatch", op: "set", value: null });
  });
});
