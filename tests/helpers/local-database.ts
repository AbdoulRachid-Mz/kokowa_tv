// Les tests qui écrivent ne doivent jamais viser la base de production : bun charge
// .env automatiquement, donc DATABASE_URL y pointe par défaut.
const url = (() => {
  try {
    return new URL(process.env.DATABASE_URL ?? "");
  } catch {
    return null;
  }
})();

/** Vrai seulement si DATABASE_URL vise un PostgreSQL local. */
export const isLocalDatabase = ["localhost", "127.0.0.1", "[::1]"].includes(url?.hostname ?? "");

/** Base locale dont le nom contient « test » : les tests peuvent en effacer le contenu. */
export const isDisposableDatabase = isLocalDatabase && /test/i.test(url?.pathname ?? "");
