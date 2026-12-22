// lib/server/action-guard.ts
// Contrôles d'accès des Server Actions.
//
// Une fonction "use server" est un point d'entrée HTTP public : elle peut être
// appelée directement, sans passer par l'interface d'administration. Le contrôle
// de rôle fait côté navigateur (layout /ad) ne protège donc rien : chaque action
// qui modifie des données doit vérifier elle-même l'appelant.

import { getCurrentUser, type CurrentUser } from "@/lib/auth";

/** Rôles de l'équipe autorisés dans l'administration (mêmes que le layout /ad). */
export const STAFF_ROLES = ["admin", "editor", "moderator", "fighter_manager"] as const;

export class ActionAuthError extends Error {
  /** 401 : pas connecté ; 403 : connecté mais pas autorisé. */
  readonly status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.status = status;
    this.name = "ActionAuthError";
  }
}

/** Rôle normalisé (la base peut contenir « Admin », « admin  »…). */
function normalizedRole(user: CurrentUser | null): string {
  return String(user?.role ?? "").trim().toLowerCase();
}

/** Exige un utilisateur connecté (n'importe quel rôle). */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ActionAuthError("Connexion requise.", 401);
  return user;
}

/** Exige un membre de l'équipe (admin, éditeur, modérateur, gestionnaire de lutteurs). */
export async function requireStaff(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    // Pas de cookie de session valide : il suffit de recharger la page (ou de se reconnecter)
    throw new ActionAuthError("Session expirée : rechargez la page ou reconnectez-vous.", 401);
  }
  if (!(STAFF_ROLES as readonly string[]).includes(normalizedRole(user))) {
    throw new ActionAuthError("Accès refusé : réservé à l'équipe Kokowa TV.");
  }
  return user;
}

/** Exige un administrateur. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new ActionAuthError("Session expirée : rechargez la page ou reconnectez-vous.", 401);
  }
  if (normalizedRole(user) !== "admin") {
    throw new ActionAuthError("Accès refusé : privilèges administrateur requis.");
  }
  return user;
}
