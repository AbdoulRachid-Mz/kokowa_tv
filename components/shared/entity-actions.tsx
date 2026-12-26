"use client";

import { useState } from "react";
import { MoreVertical, Share2 } from "lucide-react";
import { InteractionButton } from "@/components/shared/interactions-button";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useInteractions } from "@/hooks/use-interactions";
import { cn } from "@/lib/utils";

interface EntityActionsProps {
  entityType: "fighter" | "match" | "edition" | "article";
  entityId: number;
  className?: string;
}

/**
 * Actions d'une fiche : aimer, suivre, enregistrer, partager.
 * Sur téléphone, deux boutons restent visibles et les autres passent dans un tiroir.
 */
export function EntityActions({ entityType, entityId, className }: EntityActionsProps) {
  const [open, setOpen] = useState(false);
  const { handleShare } = useInteractions(entityType, entityId);
  const target = { entityType, entityId };

  const secondary = (buttonClass?: string) => (
    <>
      <InteractionButton type="bookmark" variant="outline" className={buttonClass} {...target} />
      <Button
        variant="outline"
        className={cn("h-10 gap-2 px-3 text-base", buttonClass)}
        onClick={() => handleShare("copy")}
      >
        <Share2 className="size-5" aria-hidden="true" />
        Partager
      </Button>
    </>
  );

  return (
    <div className={cn("flex items-center gap-2 sm:flex-wrap sm:gap-3", className)}>
      <InteractionButton type="like" className="flex-1 sm:flex-none" {...target} />
      {/* On suit un lutteur ou une compétition, pas un article */}
      {entityType !== "article" && (
        <InteractionButton type="follow" variant="outline" className="flex-1 sm:flex-none" {...target} />
      )}

      <div className="hidden gap-3 sm:flex sm:flex-wrap">{secondary()}</div>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="size-10 sm:hidden"
            aria-label="Plus d'options"
          >
            <MoreVertical className="size-5" aria-hidden />
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Options</DrawerTitle>
            <DrawerDescription className="sr-only">Autres actions disponibles</DrawerDescription>
          </DrawerHeader>
          <div
            className="flex flex-col gap-2 px-4 pb-8"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("button")) setOpen(false);
            }}
          >
            {secondary("h-12 w-full justify-start px-4")}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
