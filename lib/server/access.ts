// lib/server/access.ts
// Contrôles d'accès aux données personnelles (messages, notifications, interactions).
// Complète action-guard.ts : « l'équipe, ou la personne concernée ».

import { ActionAuthError, STAFF_ROLES, requireUser } from "@/lib/server/action-guard";

export interface Viewer {
  /** Identifiant PostgreSQL, null si le visiteur n'est pas connecté. */
  userId: number | null;
  isStaff: boolean;
}

/** Appelant courant. Ne lève pas d'erreur pour un visiteur anonyme. */
export async function getViewer(): Promise<Viewer> {
  try {
    const user = await requireUser();
    const role = String(user.role ?? "").trim().toLowerCase();
    return {
      userId: user.user_id != null ? Number(user.user_id) : null,
      isStaff: (STAFF_ROLES as readonly string[]).includes(role),
    };
  } catch (error) {
    if (error instanceof ActionAuthError) return { userId: null, isStaff: false };
    throw error;
  }
}

/** Exige que l'appelant soit de l'équipe ou l'un des utilisateurs concernés. */
export async function requireSelfOrStaff(...ownerIds: unknown[]): Promise<Viewer> {
  await requireUser();
  const viewer = await getViewer();
  const isOwner =
    viewer.userId != null && ownerIds.some((id) => id != null && Number(id) === viewer.userId);
  if (!viewer.isStaff && !isOwner) {
    throw new ActionAuthError("Accès refusé : ces données appartiennent à un autre utilisateur.");
  }
  return viewer;
}

/** Statut HTTP d'une erreur : 401 / 403 pour un refus d'accès, sinon 500. */
export function errorStatus(error: unknown): number {
  if (error instanceof ActionAuthError) {
    return (error as { status?: number }).status ?? 403;
  }
  return 500;
}
