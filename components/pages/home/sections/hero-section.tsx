import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Smartphone, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HomeEdition } from "@/lib/server/home-data";
import { SITE } from "@/lib/site";

const TIMELINE_LABELS = {
  live: "En direct",
  ongoing: "En cours",
  upcoming: "Bientôt",
  finished: "Dernière édition",
  unknown: "Édition",
} as const;

function formatDates({ startDate, endDate }: HomeEdition): string | null {
  if (!startDate) return null;
  const format = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const start = new Date(`${startDate}T00:00:00Z`);
  return endDate && endDate !== startDate
    ? format.formatRange(start, new Date(`${endDate}T00:00:00Z`))
    : format.format(start);
}

export function HeroSection({ edition }: { edition: HomeEdition | null }) {
  const dates = edition && formatDates(edition);

  return (
    <section className="relative isolate overflow-hidden rounded-2xl text-white sm:rounded-3xl">
      <Image src={SITE.defaultCover} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/65 to-black/35" />

      <div className="flex min-h-[26rem] flex-col justify-end gap-5 p-5 sm:min-h-[30rem] sm:p-10 lg:p-14">
        {edition && (
          <Link
            href={`/editions/${edition.id}`}
            className="flex w-fit max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-black/50 px-3 py-2 text-sm outline-none backdrop-blur transition-colors hover:bg-black/70 focus-visible:ring-[3px] focus-visible:ring-white/60"
          >
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
              {TIMELINE_LABELS[edition.timeline]}
            </span>
            <span className="font-medium">
              {edition.competition}, {edition.number}
              <sup>e</sup> édition
            </span>
            {dates && (
              <span className="flex items-center gap-1.5 text-white/80">
                <CalendarDays className="size-4" aria-hidden />
                {dates}
              </span>
            )}
          </Link>
        )}

        <h1 className="max-w-3xl text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          La lutte traditionnelle du Niger, combat après combat
        </h1>
        <p className="max-w-xl text-pretty text-base text-white/85 sm:text-lg">
          Les combats en direct, les résultats, le classement des régions et le parcours de chaque lutteur.
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button size="lg" asChild>
            <Link href="/matches">
              <Swords aria-hidden />
              Voir les combats
            </Link>
          </Button>
          <Button size="lg" variant="secondary" asChild>
            <a href={SITE.playStoreUrl} target="_blank" rel="noopener noreferrer">
              <Smartphone aria-hidden />
              Application Android
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
