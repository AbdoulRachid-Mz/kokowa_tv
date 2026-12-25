// components/entities/archive-card.tsx
"use client";

import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { Badge } from "@/components/ui/badge";
import { ArchiveFighterAchievement } from "@/types";
import { EyeOff, History, MapPin, User } from "lucide-react";
import { achievementPosition } from "@/utils/format-labels";
import { cn } from "@/lib/utils";
import { BaseCardProps, CardActionMenu } from "./entity-cards";

export { ArchiveCard as ArchiveAchievementCard };

export function ArchiveCard({
  item,
  viewMode = "grid",
  status,
  isCliquable = true,
  isMini = false,
  activeAction = "view",
  onEdit,
  onView,
  onDelete,
  className,
}: BaseCardProps<ArchiveFighterAchievement>) {
  const archive = item;
  const isListView = viewMode === "list";
  const isCompact = viewMode === "compact" || isMini;

  const handleMainAction = () => {
    if (!isCliquable) return;
    if (activeAction === "view" && onView) onView(archive);
    else if (activeAction === "edit" && onEdit) onEdit(archive);
    else if (activeAction === "delete" && onDelete) onDelete(archive);
    else if (onView) onView(archive);
  };

  const position = achievementPosition(archive.position);

  const getStatusBorder = (status?: string) => {
    switch (status) {
      case "success":
        return "border-l-4 border-l-green-500";
      case "warning":
        return "border-l-4 border-l-yellow-500";
      case "error":
        return "border-l-4 border-l-red-500";
      case "info":
        return "border-l-4 border-l-blue-500";
      case "default":
        return "border-l-4 border-l-gray-300";
      default:
        return "";
    }
  };

  const hasActions = onEdit || onView || onDelete;

  return (
    <Card
      className={cn(
        "hover:shadow-md transition-all duration-300 group relative overflow-hidden",
        isListView && "flex items-center",
        isCliquable && "cursor-pointer active:scale-[0.98]",
        getStatusBorder(status),
        className,
      )}
      onClick={handleMainAction}
    >
      <div
        className={cn(
          "p-2 flex w-full gap-3",
          isListView ? "flex-row items-center" : "flex-col",
        )}
      >
        {/* Header Area */}
        <div className={cn("flex items-center gap-3", !isListView && "w-full")}>
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
            <History className="h-5 w-5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <Typography
                variant={isCompact ? "body-sm" : "h4"}
                weight="bold"
                className="truncate group-hover:text-primary transition-colors"
              >
                {archive.title}
              </Typography>
              {!isListView && hasActions && (
                <div
                  className="flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <CardActionMenu
                    onEdit={onEdit ? () => onEdit(archive) : undefined}
                    onView={onView ? () => onView(archive) : undefined}
                    onDelete={onDelete ? () => onDelete(archive) : undefined}
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge
                className={cn(
                  "text-[10px] h-5",
                  position.color,
                )}
              >
                {position.icon} {position.label}
              </Badge>
              {archive.year && (
                <Typography variant="caption2" theme="muted">
                  {archive.year}
                </Typography>
              )}
            </div>
          </div>

          {isListView && hasActions && (
            <div
              className="flex-shrink-0 ml-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <CardActionMenu
                onEdit={onEdit ? () => onEdit(archive) : undefined}
                onView={onView ? () => onView(archive) : undefined}
                onDelete={onDelete ? () => onDelete(archive) : undefined}
              />
            </div>
          )}
        </div>

        {/* Content Area */}
        {!isCompact && (
          <div
            className={cn(
              "space-y-2",
              isListView &&
                "flex-1 px-4 border-l border-r border-border/50 mx-4",
            )}
          >
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {archive.fighter && (
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <User className="h-3 w-3" />
                  <span>
                    {archive.fighter.first_name} {archive.fighter.last_name}
                  </span>
                </div>
              )}
              {archive.region && (
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  <span>{archive.region.name}</span>
                </div>
              )}
            </div>

            {archive.description && (
              <Typography
                variant="caption1"
                theme="muted"
                className="line-clamp-2 italic"
              >
                {archive.description}
              </Typography>
            )}

            {archive.is_active === false && (
              <Badge variant="outline" className="text-[9px] h-4 gap-1">
                <EyeOff className="h-2.5 w-2.5" />
                Masqué du site
              </Badge>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
