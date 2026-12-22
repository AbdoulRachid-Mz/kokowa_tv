// lib/protected-tables.ts
/** Tables que l'administration ne peut jamais vider : comptes, réglages, migrations. */
export const PROTECTED_TABLES: readonly string[] = [
  "users",
  "account",
  "app_settings",
  "migrations",
  "migrations_history",
  "_prisma_migrations",
];

export interface EmptyTablesPlan {
  /** Tables vidées, y compris celles qui ne peuvent pas exister sans une table choisie. */
  emptied: { table: string; rows: number; requested: boolean }[];
  /** Lignes conservées qui perdent leur lien vers une table vidée. */
  detached: { table: string; column: string; rows: number }[];
}
