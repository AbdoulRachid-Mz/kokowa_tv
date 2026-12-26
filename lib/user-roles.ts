/** Rôles des comptes, du moins au plus de droits. */
export const USER_ROLES = ["user", "fighter_manager", "moderator", "editor", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];
