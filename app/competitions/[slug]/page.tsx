import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EditionCard } from "@/components/pages/editions/edition-card";
import { EmptyState } from "@/components/pages/shared/page-header";
import { safeImageSrc } from "@/lib/safe-image-src";
import { getPublicCompetition } from "@/lib/server/public-pages";
import { SITE } from "@/lib/site";
import { breadcrumbs, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/shared/json-ld";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 60;

const loadCompetition = cache(async (slug: string) => {
  const competition = await getPublicCompetition(decodeURIComponent(slug));
  if (!competition) notFound();
  return competition;
});

const competitionPath = ({ slug }: { slug: string }) => `/competitions/${encodeURIComponent(slug)}`;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const competition = await loadCompetition((await params).slug);
  return pageMetadata({
    title: competition.name,
    description:
      competition.description ??
      `${competition.name} : éditions, dates et vainqueurs en lutte traditionnelle nigérienne.`,
    path: competitionPath(competition),
    image: competition.image,
  });
}

export default async function CompetitionPage({ params }: PageProps) {
  const competition = await loadCompetition((await params).slug);

  return (
    <div className="space-y-8">
      <JsonLd
        items={[
          breadcrumbs(
            { name: "Compétitions", path: "/competitions" },
            { name: competition.name, path: competitionPath(competition) },
          ),
        ]}
      />
      <Link
        href="/competitions"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Toutes les compétitions
      </Link>

      <header className="relative isolate flex min-h-52 flex-col justify-end overflow-hidden rounded-2xl p-5 text-white sm:min-h-72 sm:p-8">
        <Image
          src={competition.image ? safeImageSrc(competition.image) : SITE.defaultCover}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/55 to-black/20" />
        <h1 className="text-balance text-2xl font-extrabold tracking-tight sm:text-4xl">{competition.name}</h1>
        {competition.description && (
          <p className="mt-2 max-w-2xl text-pretty text-white/85">{competition.description}</p>
        )}
      </header>

      <section aria-labelledby="editions" className="space-y-4">
        <h2 id="editions" className="text-lg font-semibold sm:text-xl">
          Éditions
        </h2>
        {competition.editions.length === 0 ? (
          <EmptyState>Aucune édition publiée pour le moment.</EmptyState>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {competition.editions.map((edition) => (
              <li key={edition.id}>
                <EditionCard edition={edition} showCompetition={false} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
