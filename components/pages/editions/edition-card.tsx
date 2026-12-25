import Link from "next/link";
import { CalendarDays, ChevronRight, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { editionName, formatEditionDates, plural, TIMELINE_LABELS } from "@/lib/editions/format";
import type { PublicEdition } from "@/lib/server/public-pages";

interface EditionCardProps {
  edition: PublicEdition;
  /** Sur la page d'une compétition, son nom est déjà en titre. */
  showCompetition?: boolean;
}

export function EditionCard({ edition, showCompetition = true }: EditionCardProps) {
  const isCurrent = edition.timeline === "live" || edition.timeline === "ongoing";
  const dates = formatEditionDates(edition.startDate, edition.endDate);
  const counts = [
    edition.fighters > 0 && plural(edition.fighters, "lutteur"),
    edition.regions > 0 && plural(edition.regions, "région"),
    edition.matches > 0 && plural(edition.matches, "combat"),
  ].filter(Boolean);

  return (
    <Link
      href={`/editions/${edition.id}`}
      className="group flex h-full flex-col gap-3 rounded-xl border bg-card p-4 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-5"
    >
      <span className="flex items-center justify-between gap-3">
        <Badge variant={isCurrent ? "default" : "secondary"}>{TIMELINE_LABELS[edition.timeline]}</Badge>
        <span className="text-sm tabular-nums text-muted-foreground">{edition.year}</span>
      </span>

      <span>
        <span className="block text-lg font-semibold leading-tight">
          {showCompetition ? edition.competition : editionName(edition.number)}
        </span>
        {showCompetition && (
          <span className="mt-0.5 block text-sm text-muted-foreground">{editionName(edition.number)}</span>
        )}
      </span>

      {edition.theme && <span className="line-clamp-2 text-sm text-muted-foreground">{edition.theme}</span>}

      <span className="mt-auto space-y-2 text-sm">
        {dates && (
          <span className="flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {dates}
          </span>
        )}
        {edition.winner && (
          <span className="flex items-center gap-2">
            <Trophy className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
            <span>
              Vainqueur : <span className="font-medium">{edition.winner}</span>
            </span>
          </span>
        )}
        <span className="flex items-center justify-between gap-3 text-muted-foreground">
          <span>{counts.join(" · ")}</span>
          <ChevronRight
            className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden
          />
        </span>
      </span>
    </Link>
  );
}
