"use client";

import type { ComponentType, MouseEvent } from "react";
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface CardAction {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  onClick: () => void;
  className?: string;
}

interface CardActionMenuProps {
  onEdit?: () => void;
  onView?: () => void;
  onDelete?: () => void;
  extraActions?: CardAction[];
  entityName?: string;
  /** Bouton dans le flux de la carte, au lieu du coin supérieur droit */
  inline?: boolean;
}

/** Menu « … » des cartes de l'administration. Un clic dans le menu n'ouvre pas la carte. */
export function CardActionMenu({
  onEdit,
  onView,
  onDelete,
  extraActions = [],
  entityName = "cet élément",
  inline = false,
}: CardActionMenuProps) {
  const actions: CardAction[] = [
    ...(onView ? [{ id: "view", label: "Voir", icon: Eye, onClick: onView }] : []),
    ...(onEdit ? [{ id: "edit", label: "Modifier", icon: Pencil, onClick: onEdit }] : []),
    ...extraActions,
    ...(onDelete
      ? [
          {
            id: "delete",
            label: "Supprimer",
            icon: Trash2,
            onClick: onDelete,
            className: "text-destructive focus:text-destructive",
          },
        ]
      : []),
  ];
  if (actions.length === 0) return null;

  const stop = (event: MouseEvent) => event.stopPropagation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          title={`Actions sur ${entityName}`}
          aria-label={`Actions sur ${entityName}`}
          className={cn("h-8 w-8 rounded-full bg-primary/20 text-primary", !inline && "absolute right-4 top-4 z-2")}
          onClick={stop}
        >
          <MoreHorizontal className={inline ? "h-4 w-4" : "h-6 w-6"} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={stop}>
        {actions.map(({ id, label, icon: Icon, onClick, className }) => (
          <DropdownMenuItem key={id} onClick={onClick} className={className}>
            <Icon className="mr-2 h-4 w-4" /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
