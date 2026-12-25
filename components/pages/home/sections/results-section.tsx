import Link from "next/link";
import { Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { HomeFighter, HomeResult } from "@/lib/server/home-data";
import { SectionHeading } from "./section-heading";

function Fighter({ fighter, isWinner = false }: { fighter: HomeFighter; isWinner?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <Avatar className="size-10">
        <AvatarImage src={fighter.image || undefined} alt="" className="object-cover" />
        <AvatarFallback className="bg-primary/10 text-sm text-primary">{fighter.name.charAt(0)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate", isWinner ? "font-semibold" : "text-muted-foreground")}>
          {fighter.name}
        </span>
        {fighter.region && <span className="block truncate text-xs text-muted-foreground">{fighter.region}</span>}
      </span>
      {isWinner && (
        <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Trophy className="size-4" aria-hidden />
          Vainqueur
        </span>
      )}
    </span>
  );
}

export function ResultsSection({ results }: { results: HomeResult[] }) {
  if (results.length === 0) return null;

  return (
    <section aria-labelledby="resultats">
      <SectionHeading
        id="resultats"
        title="Derniers résultats"
        link={{ href: "/matches?tab=completed", label: "Tous les résultats" }}
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {results.map((result) => (
          <li key={result.id}>
            <Link
              href={`/matches/${result.id}`}
              className="flex h-full flex-col gap-3 rounded-xl border bg-card p-4 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Fighter fighter={result.winner} isWinner />
              <Fighter fighter={result.loser} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
