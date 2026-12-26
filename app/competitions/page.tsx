import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/pages/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { editionName, formatEditionDates, plural, TIMELINE_LABELS } from "@/lib/editions/format";
import { safeImageSrc } from "@/lib/safe-image-src";
import { getPublicCompetitions } from "@/lib/server/public-pages";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Compétitions",
  description: "Sabre National, coupes et tournois : les compétitions de lutte traditionnelle au Niger.",
  path: "/competitions",
});

export const revalidate = 60;

export default async function CompetitionsPage() {
  const competitions = await getPublicCompetitions();

  return (
    <div className="space-y-8">
      <PageHeader title="Compétitions" description="Sabre National, coupes et tournois de lutte traditionnelle." />

      {competitions.length === 0 ? (
        <EmptyState>Aucune compétition à afficher pour le moment.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {competitions.map((competition) => {
            const latest = competition.editions[0];
            const isCurrent = latest?.timeline === "live" || latest?.timeline === "ongoing";
            return (
              <li key={competition.id}>
                <Link
                  href={`/competitions/${encodeURIComponent(competition.slug)}`}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <span className="relative block aspect-[16/9] bg-muted">
                    <Image
                      src={competition.image ? safeImageSrc(competition.image) : SITE.defaultCover}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                    {latest && isCurrent && (
                      <Badge className="absolute left-3 top-3">{TIMELINE_LABELS[latest.timeline]}</Badge>
                    )}
                  </span>
                  <span className="flex flex-1 items-end justify-between gap-3 p-4">
                    <span className="min-w-0">
                      <span className="block text-lg font-semibold leading-tight">{competition.name}</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {latest
                          ? [editionName(latest.number), formatEditionDates(latest.startDate, latest.endDate)]
                              .filter(Boolean)
                              .join(", ")
                          : "Aucune édition publiée"}
                      </span>
                      {competition.editions.length > 1 && (
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {plural(competition.editions.length, "édition")}
                        </span>
                      )}
                    </span>
                    <ChevronRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
