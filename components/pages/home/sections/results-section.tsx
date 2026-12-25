import Link from "next/link";
import { MatchFighter } from "@/components/pages/matches/match-fighter";
import type { HomeResult } from "@/lib/server/home-data";
import { SectionHeading } from "./section-heading";

export function ResultsSection({ results }: { results: HomeResult[] }) {
  if (results.length === 0) return null;

  return (
    <section aria-labelledby="resultats">
      <SectionHeading
        id="resultats"
        title="Derniers résultats"
        link={{ href: "/matches?tab=completed", label: "Tous les résultats" }}
      />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {results.map((result) => (
          <li key={result.id}>
            <Link
              href={`/matches/${result.id}`}
              className="flex h-full flex-col gap-3 rounded-xl border bg-card p-4 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <MatchFighter {...result.winner} outcome="winner" />
              <MatchFighter {...result.loser} outcome="loser" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
