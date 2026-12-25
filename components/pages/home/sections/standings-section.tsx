import Link from "next/link";
import { RegionFlag } from "@/components/pages/regions/region-flag";
import type { HomeRegion } from "@/lib/server/home-data";
import { SectionHeading } from "./section-heading";

export function StandingsSection({ editionId, regions }: { editionId?: number; regions: HomeRegion[] }) {
  const best = regions[0]?.points ?? 0;
  if (best === 0) return null;

  // Deux régions à égalité de points partagent la même place
  const rankOf = (points: number) => regions.findIndex((region) => region.points === points) + 1;

  return (
    <section aria-labelledby="classement">
      <SectionHeading
        id="classement"
        title="Classement des régions"
        link={editionId ? { href: `/editions/${editionId}`, label: "L'édition" } : undefined}
      />
      <ol className="divide-y rounded-xl border bg-card">
        {regions.map((region) => (
          <li key={region.id}>
            <Link
              href={`/regions/${region.id}`}
              className="flex items-center gap-3 px-4 py-2.5 outline-none transition-colors hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50"
            >
              <span className="w-5 text-center text-sm font-bold tabular-nums text-muted-foreground">
                {rankOf(region.points)}
              </span>
              <RegionFlag name={region.name} image={region.flag} className="size-9" />
              <span className="min-w-0 flex-1">
                <span className="flex justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{region.name}</span>
                  <span className="shrink-0 tabular-nums">
                    <strong>{region.points}</strong> pts
                  </span>
                </span>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${(region.points / best) * 100}%` }}
                  />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
