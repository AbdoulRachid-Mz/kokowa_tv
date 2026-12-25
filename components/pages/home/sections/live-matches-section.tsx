"use client";

import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useLiveMatches } from "@/hooks/use-matches";
import type { Match } from "@/types";
import { formatMatchStatus } from "@/utils/format-labels";
import { SectionHeading } from "./section-heading";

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

/** Visible seulement pendant un combat : le reste du temps, les derniers résultats suffisent. */
export function LiveMatchesSection() {
  const { matches } = useLiveMatches({ limit: 6 });
  if (matches.length === 0) return null;

  return (
    <section aria-labelledby="direct">
      <SectionHeading id="direct" title="En direct maintenant" link={{ href: "/matches?tab=live", label: "Tous les directs" }} />
      <ul className="flex flex-wrap gap-4">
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
    </section>
  );
}
