// tests/match-periods.test.ts
// Nécessite un PostgreSQL local avec le schéma, dont le nom contient « test » (contenu effacé) :
//   DATABASE_URL=postgresql://…@127.0.0.1/kokowa_test DB_DRIVER=pg bun test tests/match-periods.test.ts
import { beforeEach, describe, expect, it, mock, setDefaultTimeout } from "bun:test";
import "./helpers/mock-staff-session";
import { isDisposableDatabase } from "./helpers/local-database";

setDefaultTimeout(30_000);
mock.module("next/cache", () => ({
  revalidatePath: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
  unstable_cache: (fn: unknown) => fn,
}));

const { pool } = await import("@/lib/db/neon-client");
const { createEliminationMatch } = await import("@/actions/matches");
const { updateRegionPoints } = await import("@/lib/services/match-update.service");

const rows = async (sql: string) => (await pool.query(sql)).rows as any[];

describe.skipIf(!isDisposableDatabase)("Combats du matin et du soir", () => {
  beforeEach(async () => {
    await pool.query("TRUNCATE regions, fighters, coaches, referees, competitions, competition_editions, messages CASCADE");
    await pool.query(`
      INSERT INTO regions (id, name, code, stadium_name, stadium_image) VALUES (1, 'Maradi', 'MA', 'S', 'i'), (2, 'Tahoua', 'TA', 'S', 'i'), (3, 'Dosso', 'DO', 'S', 'i');
      INSERT INTO fighters (id, first_name, last_name, region_id)
        SELECT i, 'L', i::text, CASE WHEN i <= 4 THEN 1 WHEN i <= 8 THEN 2 ELSE 3 END FROM generate_series(1, 10) i;
      INSERT INTO competitions (id, name, slug) VALUES (1, 'Sabre', 'sabre');
      INSERT INTO competition_editions (id, competition_id, edition_number, year) VALUES (1, 1, 1, 2026);
      INSERT INTO edition_regions (edition_id, region_id) VALUES (1, 1), (1, 2), (1, 3);
      INSERT INTO edition_fighters (edition_id, fighter_id, region_id) SELECT 1, id, region_id FROM fighters;
      INSERT INTO phases (id, edition_id, name, phase_order, phase_type) VALUES (1, 1, 'Finale', 1, 'final'), (2, 1, 'Poules', 2, 'group');
      INSERT INTO phase_groups (id, phase_id, name, group_order) VALUES (1, 1, 'Tour 1', 1), (2, 2, 'A', 1);
    `);
  });

  const add = (group: number, fighter1_id: number, fighter2_id: number | null, period: "matin" | "soir") =>
    createEliminationMatch(group, { fighter1_id, fighter2_id, period });

  it("un combat du soir ne change pas la période des combats du matin", async () => {
    const morning = await add(1, 1, 5, "matin");
    const evening = await add(1, 2, 6, "soir");
    const reversed = await add(1, 7, 3, "soir"); // mêmes régions, ordre inversé
    expect(evening.subGroupId).not.toBe(morning.subGroupId);
    expect(reversed.subGroupId).toBe(evening.subGroupId);
    expect((await add(1, 4, 8, "matin")).subGroupId).toBe(morning.subGroupId);
    expect(await rows("SELECT period, sub_group_order FROM sub_groups ORDER BY id")).toEqual([
      { period: "matin", sub_group_order: 1 },
      { period: "soir", sub_group_order: 2 },
    ]);
  });

  it("sépare aussi les lutteurs sans adversaire", async () => {
    const morning = await add(1, 1, null, "matin");
    expect((await add(1, 2, null, "soir")).subGroupId).not.toBe(morning.subGroupId);
  });

  it("en phase de groupes, une rencontre entre deux régions reste unique", async () => {
    const first = await add(2, 1, 5, "matin");
    expect((await add(2, 2, 6, "soir")).subGroupId).toBe(first.subGroupId);
  });

  it("additionne les points des régions sur toute l'édition", async () => {
    await pool.query(`
      INSERT INTO sub_groups (id, group_id, name, sub_group_order, region1_id, region2_id) VALUES (1, 1, 'a', 1, 1, 2), (2, 1, 'b', 2, 1, 3), (3, 1, 'c', 3, 3, 3);
      INSERT INTO matches (sub_group_id, match_number, match_date, fighter1_id, fighter2_id, winner_fighter_id, loser_fighter_id, match_result, status) VALUES
        (1, 1, now(), 1, 5, 1, 5, 'fighter1_win', 'completed'), (1, 2, now(), 2, 6, 6, 2, 'fighter2_win', 'completed'),
        (2, 3, now(), 3, 9, 3, 9, 'fighter1_win', 'completed'), (3, 4, now(), 9, 10, NULL, NULL, 'draw', 'completed'),
        (1, 5, now(), 4, 7, 4, 7, 'fighter1_win', 'live');
      UPDATE edition_regions SET points = 99;
    `);
    await updateRegionPoints(pool as any, 1);
    expect(await rows("SELECT region_id, points FROM edition_regions ORDER BY region_id")).toEqual([
      { region_id: 1, points: 6 },
      { region_id: 2, points: 3 },
      { region_id: 3, points: 1 },
    ]);
  });
});
