import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CheckCircle2, Trophy } from "lucide-react";
import { EditionParticipants } from "@/components/pages/editions/edition-participants";
import { ResultsSection } from "@/components/pages/home/sections/results-section";
import { StandingsSection } from "@/components/pages/home/sections/standings-section";
import { EntityActions } from "@/components/shared/entity-actions";
import { Badge } from "@/components/ui/badge";
import { editionName, formatEditionDates, TIMELINE_LABELS } from "@/lib/editions/format";
import { safeImageSrc } from "@/lib/safe-image-src";
import { getPublicEdition, type PublicPhase } from "@/lib/server/public-pages";
import { SITE } from "@/lib/site";
import { absoluteUrl, breadcrumbs, pageMetadata, publisher } from "@/lib/seo";
import { JsonLd } from "@/components/shared/json-ld";
import { cn } from "@/lib/utils";
import { formatPhaseType } from "@/utils/format-labels";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const revalidate = 30;

const loadEdition = cache(async (id: string) => {
  if (!/^\d{1,9}$/.test(id)) notFound();
  const edition = await getPublicEdition(Number(id));
  if (!edition) notFound();
  return edition;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const edition = await loadEdition((await params).id);
  const name = `${edition.competition}, ${editionName(edition.number)}`;
  return pageMetadata({
    title: name,
    description: `${name} (${edition.year}) : classement des régions, résultats et lutteurs engagés.`,
    path: `/editions/${edition.id}`,
    image: edition.image,
  });
}

export default async function EditionPage({ params }: PageProps) {
  const edition = await loadEdition((await params).id);
  const title = `${edition.competition}, ${editionName(edition.number)}`;
  const dates = formatEditionDates(edition.startDate, edition.endDate);
  const hasStandings = edition.standings.some((region) => region.points > 0);
  const hasResults = edition.results.length > 0;
  const facts = [
    { label: "Lutteurs", value: edition.fighters },
    { label: "Régions", value: edition.regions },
    { label: "Combats terminés", value: edition.matches },
  ].filter((fact) => fact.value > 0);

  return (
    <div className="space-y-10">
      <JsonLd
        items={[
          breadcrumbs({ name: "Éditions", path: "/editions" }, { name: title, path: `/editions/${edition.id}` }),
          // Google refuse un événement sans date de début
          ...(edition.startDate
            ? [
                {
                  "@type": "SportsEvent",
                  name: title,
                  sport: "Lutte traditionnelle",
                  startDate: edition.startDate,
                  endDate: edition.endDate ?? undefined,
                  url: absoluteUrl(`/editions/${edition.id}`),
                  image: absoluteUrl(safeImageSrc(edition.image, SITE.shareImage)),
                  location: { "@type": "Place", name: "Niger", address: { "@type": "PostalAddress", addressCountry: "NE" } },
                  organizer: publisher,
                },
              ]
            : []),
        ]}
      />
      <div className="space-y-5">
        <Link
          href="/editions"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Toutes les éditions
        </Link>

        <header className="relative isolate flex min-h-64 flex-col justify-end gap-3 overflow-hidden rounded-2xl p-5 text-white sm:min-h-80 sm:p-8">
          <Image
            src={edition.image ? safeImageSrc(edition.image) : SITE.defaultCover}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/60 to-black/25" />
          <Badge className="w-fit">{TIMELINE_LABELS[edition.timeline]}</Badge>
          <h1 className="text-balance text-2xl font-extrabold tracking-tight sm:text-4xl">
            {edition.competition}, {editionName(edition.number)}
          </h1>
          {edition.theme && <p className="max-w-2xl text-pretty text-white/85">{edition.theme}</p>}
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/85">
            {dates && (
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4" aria-hidden />
                {dates}
              </li>
            )}
            {edition.winner && (
              <li className="flex items-center gap-2">
                <Trophy className="size-4" aria-hidden />
                Vainqueur : {edition.winner}
              </li>
            )}
          </ul>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col-reverse">
                <dt className="text-sm text-muted-foreground">{fact.label}</dt>
                <dd className="text-2xl font-bold tabular-nums">{fact.value.toLocaleString("fr-FR")}</dd>
              </div>
            ))}
          </dl>
          <EntityActions entityType="edition" entityId={edition.id} />
        </div>
      </div>

      {(hasStandings || hasResults) && (
        <div className={cn("grid grid-cols-1 gap-10", hasStandings && hasResults && "lg:grid-cols-[2fr_3fr]")}>
          {hasStandings && <StandingsSection regions={edition.standings} />}
          <ResultsSection results={edition.results} />
        </div>
      )}

      {edition.phases.length > 0 && (
        <section aria-labelledby="phases" className="space-y-4">
          <h2 id="phases" className="text-xl font-bold tracking-tight sm:text-3xl">
            Phases
          </h2>
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {edition.phases.map((phase) => (
              <li key={phase.id}>
                <Phase phase={phase} />
              </li>
            ))}
          </ol>
        </section>
      )}

      <EditionParticipants fighters={edition.participants} />
    </div>
  );
}

function Phase({ phase }: { phase: PublicPhase }) {
  const type = formatPhaseType(phase.type);
  return (
    <div className="h-full space-y-3 rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold leading-tight">{phase.name}</h3>
          {type !== phase.name && <p className="text-sm text-muted-foreground">{type}</p>}
        </div>
        {phase.isCompleted && (
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="size-4" aria-hidden />
            Terminée
          </span>
        )}
      </div>
      {phase.matches > 0 && (
        <div className="space-y-1.5">
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(phase.played / phase.matches) * 100}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {phase.played} combat{phase.played > 1 ? "s" : ""} sur {phase.matches}
          </p>
        </div>
      )}
    </div>
  );
}
