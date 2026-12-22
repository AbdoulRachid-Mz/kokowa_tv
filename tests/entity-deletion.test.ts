// tests/entity-deletion.test.ts
// Nécessite un PostgreSQL local avec le schéma, dont le nom contient « test » (contenu effacé) :
//   DATABASE_URL=postgresql://…@127.0.0.1/kokowa_test DB_DRIVER=pg bun test tests/entity-deletion.test.ts
import { beforeEach, describe, expect, it, mock } from "bun:test";
import { isDisposableDatabase } from "./helpers/local-database";

const purges: any[] = [];
mock.module("@/lib/realtime/rtdb-sync", () => ({
  purgeRealtime: async (purge: any) => {
    purges.push(purge);
  },
}));

const { pool } = await import("@/lib/db/neon-client");
const { removeEntity, getEntityDeletionImpact } = await import("@/lib/server/entity-deletion");
const { planEmptyTables, emptyTables } = await import("@/lib/server/table-emptying");

const count = async (table: string) =>
  (await pool.query(`SELECT COUNT(*)::int AS count FROM ${table}`)).rows[0].count as number;

const messageOf = (promise: Promise<unknown>) =>
  promise.then(
    () => "aucune erreur",
    (error: Error) => error.message,
  );

describe.skipIf(!isDisposableDatabase)("Suppression des données", () => {
  beforeEach(async () => {
    purges.length = 0;
    await pool.query("TRUNCATE regions, fighters, coaches, referees, competitions, competition_editions, messages CASCADE");
    await pool.query(`
      INSERT INTO regions (id, name, code, stadium_name, stadium_image) VALUES (1, 'Maradi', 'MA', 'S', 'i'), (2, 'Tillabéri', 'TI', 'S', 'i'), (3, 'Vide', 'VI', 'S', 'i');
      INSERT INTO fighters (id, first_name, last_name, region_id) VALUES (1, 'A', 'Un', 1), (2, 'B', 'Deux', 2), (3, 'C', 'Trois', 1);
      INSERT INTO coaches (id, first_name, last_name, region_id) VALUES (1, 'Co', 'Ach', 1);
      INSERT INTO referees (id, first_name, last_name) VALUES (1, 'Ar', 'Bitre');
      INSERT INTO competitions (id, name, slug) VALUES (1, 'Sabre', 'sabre'), (2, 'Autre', 'autre');
      INSERT INTO competition_editions (id, competition_id, edition_number, year, winner_region_id) VALUES (1, 1, 1, 2024, 1), (2, 2, 1, 2024, NULL);
      INSERT INTO edition_fighters (edition_id, fighter_id, region_id) VALUES (1, 1, 1), (1, 3, 1);
      INSERT INTO phases (id, edition_id, name, phase_order, phase_type) VALUES (1, 1, 'Poules', 1, 'group'), (2, 2, 'Finale', 1, 'final');
      INSERT INTO phase_groups (id, phase_id, name, group_order) VALUES (1, 1, 'A', 1), (2, 2, 'F', 1);
      INSERT INTO sub_groups (id, group_id, name, sub_group_order, region1_id, region2_id, main_referee_id)
        VALUES (1, 1, 'R1', 1, 1, 2, 1), (2, 2, 'R2', 1, 1, 2, NULL);
      INSERT INTO matches (id, sub_group_id, match_number, match_date, fighter1_id, fighter2_id)
        VALUES (1, 1, 1, now(), 1, 2), (2, 1, 2, now(), 1, 2), (3, 2, 1, now(), 1, 2);
      INSERT INTO fighter_transfers (fighter_id, from_region_id, to_region_id, transfer_date) VALUES (3, 1, 2, now());
    `);
  });

  it("refuse une compétition remplie sans confirmation et détaille son contenu", async () => {
    const message = await messageOf(removeEntity("competition", 1));
    expect(message).toContain("1 édition(s), 1 phase(s), 1 groupe(s), 1 rencontre(s), 2 combat(s)");
    expect(message).toContain("2 inscription(s) de lutteurs");
    expect(await count("competitions")).toBe(2);
    expect(purges.length).toBe(0);
  });

  it("supprime une compétition avec son contenu, sans toucher aux autres", async () => {
    await removeEntity("competition", 1, { cascade: true });
    for (const table of ["competitions", "competition_editions", "phases", "phase_groups", "sub_groups", "matches"]) {
      expect(await count(table)).toBe(1);
    }
    expect(await count("fighters")).toBe(3);
    expect(purges).toEqual([{ editionIds: [1], subGroups: [], matches: [] }]);
  });

  it("supprime chaque niveau et indique au temps réel quoi retirer", async () => {
    await removeEntity("match", 1);
    expect(purges.pop()).toEqual({ editionIds: [], subGroups: [], matches: [{ matchId: 1, subGroupId: 1, editionId: 1 }] });
    await removeEntity("sub-group", 1, { cascade: true });
    expect(purges.pop().subGroups).toEqual([{ subGroupId: 1, editionId: 1 }]);
    await removeEntity("phase-group", 1);
    await removeEntity("phase", 1);
    await removeEntity("edition", 1, { cascade: true });
    await removeEntity("competition", 1);
    expect(await count("matches")).toBe(1);
    expect(await count("competitions")).toBe(1);
  });

  it("supprime les commentaires et leurs réponses, pas ceux des autres éléments", async () => {
    await pool.query(`
      INSERT INTO users (id, username, email, password_hash) VALUES (9001, 'test-del', 'del@test.local', 'x') ON CONFLICT DO NOTHING;
      INSERT INTO messages (id, content, entity_type, entity_id, author_id, parent_message_id) VALUES
        (1, 'combat 1', 'match', 1, 9001, NULL), (2, 'réponse', 'fighter', 1, 9001, 1), (3, 'réponse à la réponse', 'match', 1, 9001, 2),
        (4, 'autre édition', 'match', 3, 9001, NULL), (5, 'lutteur 1', 'fighter', 1, 9001, NULL),
        (6, 'compétition 1', 'competition', 1, 9001, NULL), (7, 'compétition 2', 'competition', 2, 9001, NULL);
    `);
    const { dependents } = await getEntityDeletionImpact("match", 1);
    expect(dependents).toEqual([{ label: "commentaire(s)", count: 3 }]);
    expect(await messageOf(removeEntity("match", 1))).toContain("3 commentaire(s)");
    expect(await count("messages")).toBe(7);

    const impact = await getEntityDeletionImpact("phase", 1);
    expect(impact.dependents).toContainEqual({ label: "commentaire(s)", count: 3 });
    await removeEntity("competition", 1, { cascade: true });
    const { rows } = await pool.query("SELECT id FROM messages ORDER BY id");
    expect(rows.map((row: any) => row.id)).toEqual([4, 5, 7]);
  });

  it("bloque un lutteur qui a des combats, même avec confirmation", async () => {
    expect(await messageOf(removeEntity("fighter", 1, { cascade: true }))).toContain("3 combat(s)");
    expect(await count("fighters")).toBe(3);
  });

  it("supprime un lutteur sans combat avec ses transferts et inscriptions", async () => {
    const { dependents, blockers } = await getEntityDeletionImpact("fighter", 3);
    expect(blockers).toEqual([]);
    expect(dependents.map(({ label }) => label)).toEqual(["transfert(s)", "inscription(s) à des éditions"]);
    await removeEntity("fighter", 3, { cascade: true });
    expect(await count("fighter_transfers")).toBe(0);
  });

  it("n'efface jamais une édition en supprimant une région", async () => {
    const message = await messageOf(removeEntity("region", 1, { cascade: true }));
    expect(message).toContain("1 édition(s)");
    expect(message).toContain("1 coach(s)");
    expect(await count("competition_editions")).toBe(2);
    await removeEntity("region", 3);
    expect(await count("regions")).toBe(2);
  });

  it("bloque un arbitre affecté et supprime un coach", async () => {
    expect(await messageOf(removeEntity("referee", 1))).toContain("1 rencontre(s)");
    await removeEntity("coach", 1);
    expect(await count("coaches")).toBe(0);
  });

  it("signale un élément inexistant", async () => {
    expect(await messageOf(removeEntity("phase", 999))).toBe("Phase non trouvée");
  });

  it("vide une table et celles qui en dépendent obligatoirement", async () => {
    const plan = await planEmptyTables(["phases"]);
    const tables = plan.emptied.map(({ table }) => table);
    expect(tables).toEqual(["fighter_cards", "matches", "phase_groups", "phases", "sub_groups"]);
    expect(plan.emptied.filter(({ requested }) => requested).map(({ table }) => table)).toEqual(["phases"]);

    await emptyTables(["phases"], tables);
    expect(await count("matches")).toBe(0);
    expect(await count("competition_editions")).toBe(2);
    expect(purges[0].subGroups.length).toBe(2);
    expect(purges[0].matches.length).toBe(3);
  });

  it("vider les régions conserve les éditions et détache leur région", async () => {
    const plan = await planEmptyTables(["regions"]);
    const tables = plan.emptied.map(({ table }) => table);
    expect(tables).not.toContain("competition_editions");
    expect(tables).not.toContain("fighters");
    expect(plan.detached).toContainEqual({ table: "competition_editions", column: "winner_region_id", rows: 1 });

    await emptyTables(["regions"], tables);
    expect(await count("competition_editions")).toBe(2);
    expect(await count("fighters")).toBe(3);
    expect(await count("regions")).toBe(0);
  });

  it("refuse les tables protégées, inconnues, et une liste confirmée différente", async () => {
    expect(await messageOf(planEmptyTables(["users"]))).toContain("protégée");
    expect(await messageOf(planEmptyTables(['matches"; DROP TABLE users; --']))).toContain("Table inconnue");
    expect(await messageOf(planEmptyTables([]))).toContain("Aucune table");
    expect(await messageOf(emptyTables(["phases"], ["phases"]))).toContain("ont changé");
    expect(await count("phases")).toBe(2);
  });

  it("vide toute la base sauf les tables protégées", async () => {
    const { PROTECTED_TABLES } = await import("@/lib/protected-tables");
    const { rows } = await pool.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const all = rows.map((row: any) => row.tablename).filter((name: string) => !PROTECTED_TABLES.includes(name));
    await emptyTables(all, all);
    for (const table of all) expect(await count(table)).toBe(0);
  });
});
