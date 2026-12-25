"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { useLiveMatches } from "@/hooks/use-matches";
import type { Match } from "@/types";
import { formatMatchStatus } from "@/utils/format-labels";

function Fighter({ fighter }: { fighter: Match["fighter1"] }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center text-sm font-medium">
      <Avatar className="size-14">
        <AvatarImage src={fighter?.profile_image || undefined} alt="" className="object-cover" />
        <AvatarFallback className="bg-primary/10 text-primary">
          {fighter?.first_name?.charAt(0) || "?"}
        </AvatarFallback>
      </Avatar>
      {fighter ? `${fighter.first_name} ${fighter.last_name}` : "À déterminer"}
    </span>
  );
}

export function LiveMatchesSection() {
  const { matches, isLoading } = useLiveMatches({ limit: 6 });

  return (
    <section className="container mx-auto space-y-8 px-4">
      <div className="space-y-3 text-center">
        <Typography variant="h2" weight="bold">
          Les combats <span className="text-primary">en direct</span>
        </Typography>
        <Typography variant="body-lg" theme="muted" className="mx-auto max-w-2xl">
          Suivez chaque combat au moment où il se déroule dans l'arène.
        </Typography>
      </div>

      {isLoading ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : matches.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="mb-4 text-muted-foreground">Aucun combat en direct pour le moment.</p>
          <Button variant="outline" asChild>
            <Link href="/matches">
              Voir tous les combats
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="flex flex-wrap justify-center gap-4">
          {matches.map((match) => (
            <li key={match.id} className="w-full sm:w-80">
              <Link
                href={`/matches/${match.id}`}
                className="block space-y-4 rounded-xl border bg-card p-4 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Badge variant="destructive">{formatMatchStatus(match.status)}</Badge>
                <span className="flex items-start gap-2">
                  <Fighter fighter={match.fighter1} />
                  <span className="mt-4 text-sm font-bold text-primary">VS</span>
                  <Fighter fighter={match.fighter2} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
