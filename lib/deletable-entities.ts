// lib/deletable-entities.ts
// Types partagés entre le serveur et l'interface pour la suppression d'une entité.

/** Mot à taper pour confirmer une suppression définitive. */
export const CONFIRMATION_WORD = "SUPPRIMER";

export const DELETABLE_ENTITY_TYPES = [
  "competition",
  "edition",
  "phase",
  "phase-group",
  "sub-group",
  "match",
  "fighter",
  "region",
  "referee",
  "coach",
  "transfer",
  "article",
  "video",
  "media",
  "advertisement",
  "notification",
  "team-member",
  "archive",
] as const;

export type DeletableEntityType = (typeof DELETABLE_ENTITY_TYPES)[number];

/** Rôles autorisés à supprimer depuis l'administration. */
export const DELETE_ROLES = ["admin", "editor"] as const;

export interface DeletionCount {
  label: string;
  count: number;
}

export interface DeletionImpact {
  /** Données supprimées en même temps que l'élément. */
  dependents: DeletionCount[];
  /** Données qui interdisent la suppression tant qu'elles existent. */
  blockers: DeletionCount[];
}
