// @/components/shared/delete-button.tsx
"use client";

import type { ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEntityDelete } from "@/components/shared/entity-delete-provider";
import type { DeletableEntityType } from "@/lib/deletable-entities";

export interface DeleteButtonProps {
  entityType: DeletableEntityType;
  entityId: number;
  entityName?: string;
  /** Page à ouvrir après la suppression. */
  redirectPath?: string;
  onSuccess?: () => void;
  iconOnly?: boolean;
  children?: ReactNode;
  variant?: "default" | "destructive" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
  className?: string;
}

/** Bouton de suppression d'un en-tête de page. Masqué si l'utilisateur n'a pas le droit. */
export function DeleteButton({
  entityType,
  entityId,
  entityName,
  redirectPath,
  onSuccess,
  iconOnly = false,
  children = "Supprimer",
  variant = "destructive",
  size = "default",
  className,
}: DeleteButtonProps) {
  const { canDelete, requestDelete } = useEntityDelete();
  if (!canDelete) return null;

  const name = entityName ? `« ${entityName} »` : "cet élément";
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      aria-label={`Supprimer ${name}`}
      onClick={(e) => {
        e.stopPropagation();
        requestDelete({ type: entityType, id: entityId, name, redirectPath, onDeleted: onSuccess });
      }}
    >
      <Trash2 className="h-4 w-4" />
      {!iconOnly && <span>{children}</span>}
    </Button>
  );
}
