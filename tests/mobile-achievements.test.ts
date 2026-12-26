import { expect, mock, test } from "bun:test";

const calls: string[] = [];
const row = (id: number, position: string) => ({ achieveId: id, entityType: "fighter", type: "competition", position, fighterId: id });
const real = await import("@/lib/db/neon-client");
mock.module("@/lib/db/neon-client", () => ({
  ...real,
  query: async (sql: string) => {
    calls.push(sql);
    return [row(1, "2nd"), row(2, "1st")];
  },
}));
const { getMobileAchievements } = await import("@/actions/mobile/achievements");

test("l'API mobile n'envoie que les palmarès de type compétition", async () => {
  const result: any = await getMobileAchievements({ editionId: 32 });
  expect(calls[0]).toContain("fa.type = 'competition'");
  expect(result.data.competition.map((a: any) => a.fighter)).toEqual([2, 1]);
  expect(result.data.others).toEqual([]);
});
