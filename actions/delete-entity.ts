// actions/delete-entity.ts
// Point d'entrée unique des suppressions faites depuis l'administration.
//
// Les refus sont renvoyés (et non levés) : en production, Next.js remplace le
// message d'une erreur levée par une Server Action par un texte générique.
"use server";

import { requireStaff, ActionAuthError } from "@/lib/server/action-guard";
import {
  DeletionError,
  getEntityDeletionImpact,
  removeEntity,
  revalidateEverything,
  type CoreEntityType,
} from "@/lib/server/entity-deletion";
import {
  DELETABLE_ENTITY_TYPES,
  DELETE_ROLES,
  type DeletableEntityType,
  type DeletionImpact,
} from "@/lib/deletable-entities";
import { deleteFighterTransfer } from "@/actions/fighter-transfers";
import { deleteArticle } from "@/actions/articles";
import { deleteVideo } from "@/actions/videos";
import { deleteMedia } from "@/actions/media";
import { deleteAdvertisement } from "@/actions/advertisements";
import { deleteNotification } from "@/actions/notifications";
import { deleteTeamMember } from "@/actions/teams";
import { deleteArchiveFighterAchievement } from "@/actions/archives";

type Failure = { success: false; error: string };

/** Entités sans données liées : la suppression simple existante suffit. */
const SIMPLE_DELETIONS: Record<
  Exclude<DeletableEntityType, CoreEntityType>,
  (id: number) => Promise<unknown>
> = {
  transfer: deleteFighterTransfer,
  article: deleteArticle,
  video: deleteVideo,
  media: deleteMedia,
  advertisement: deleteAdvertisement,
  notification: deleteNotification,
  "team-member": deleteTeamMember,
  archive: deleteArchiveFighterAchievement,
};

const isSimple = (type: DeletableEntityType): type is keyof typeof SIMPLE_DELETIONS =>
  type in SIMPLE_DELETIONS;

async function assertCanDelete(type: DeletableEntityType, id: number) {
  const user = await requireStaff();
  const role = String(user.role ?? "").trim().toLowerCase();
  if (!(DELETE_ROLES as readonly string[]).includes(role)) {
    throw new ActionAuthError("Accès refusé : seuls les administrateurs et éditeurs peuvent supprimer.");
  }
  if (!DELETABLE_ENTITY_TYPES.includes(type) || !Number.isInteger(id) || id <= 0) {
    throw new DeletionError("not_found", "Élément à supprimer invalide.");
  }
}

function toFailure(error: unknown): Failure {
  if (error instanceof DeletionError || error instanceof ActionAuthError) {
    return { success: false, error: error.message };
  }
  console.error("Error in delete-entity:", error);
  return { success: false, error: "La suppression a échoué. Rien n'a été supprimé, réessayez." };
}

/** Détaille ce que la suppression emporterait, pour la fenêtre de confirmation. */
export async function previewEntityDeletion(
  type: DeletableEntityType,
  id: number,
): Promise<{ success: true; impact: DeletionImpact } | Failure> {
  try {
    await assertCanDelete(type, id);
    const impact = isSimple(type)
      ? { dependents: [], blockers: [] }
      : await getEntityDeletionImpact(type, id);
    return { success: true, impact };
  } catch (error) {
    return toFailure(error);
  }
}

/** `cascade` : l'utilisateur a vu et accepté la suppression des données liées. */
export async function deleteEntity(
  type: DeletableEntityType,
  id: number,
  cascade: boolean,
): Promise<{ success: true } | Failure> {
  try {
    await assertCanDelete(type, id);
    if (isSimple(type)) {
      await SIMPLE_DELETIONS[type](id);
      revalidateEverything();
    } else {
      await removeEntity(type, id, { cascade: cascade === true });
    }
    return { success: true };
  } catch (error) {
    return toFailure(error);
  }
}
