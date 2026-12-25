"use client";

import { Bookmark, Heart, UserPlus, type LucideIcon } from "lucide-react";
import { useInteractions } from "@/hooks/use-interactions";
import { cn } from "@/lib/utils";

type InteractionType = "like" | "bookmark" | "follow";

export interface InteractionButtonProps {
  type: InteractionType;
  entityType: string;
  entityId: number;
  iconOnly?: boolean;
  className?: string;
  variant?: "default" | "outline";
  size?: "sm" | "md" | "lg";
}

const CONFIG: Record<InteractionType, { icon: LucideIcon; label: string; activeLabel: string }> = {
  like: { icon: Heart, label: "J'aime", activeLabel: "Aimé" },
  bookmark: { icon: Bookmark, label: "Enregistrer", activeLabel: "Enregistré" },
  follow: { icon: UserPlus, label: "Suivre", activeLabel: "Suivi" },
};

const SIZES = {
  sm: "h-9 min-w-9 px-2 text-sm [&_svg]:size-4",
  md: "h-10 min-w-10 px-3 text-base [&_svg]:size-5",
  lg: "h-12 min-w-12 px-4 text-lg [&_svg]:size-6",
};

export function InteractionButton({
  type,
  entityType,
  entityId,
  iconOnly = false,
  className,
  variant = "default",
  size = "md",
}: InteractionButtonProps) {
  // Les gestionnaires invitent eux-mêmes à se connecter si besoin
  const { liked, bookmarked, followed, loading, handleLike, handleBookmark, handleFollow } =
    useInteractions(entityType, entityId);

  const { active, toggle } = {
    like: { active: liked, toggle: handleLike },
    bookmark: { active: bookmarked, toggle: handleBookmark },
    follow: { active: followed, toggle: handleFollow },
  }[type];

  const { icon: Icon, label, activeLabel } = CONFIG[type];

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        toggle();
      }}
      disabled={loading}
      aria-pressed={active}
      aria-label={iconOnly ? label : undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60",
        SIZES[size],
        variant === "default"
          ? "bg-primary text-primary-foreground hover:bg-primary/90"
          : "border border-input hover:bg-accent hover:text-accent-foreground",
        active && variant === "outline" && "border-primary text-primary",
        className,
      )}
    >
      <Icon className={cn(active && "fill-current")} aria-hidden="true" />
      {!iconOnly && (active ? activeLabel : label)}
    </button>
  );
}
