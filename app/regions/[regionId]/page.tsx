import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Trophy } from "lucide-react";
import { getRegionById } from "@/actions/regions";
import { RegionFlag } from "@/components/pages/regions/region-flag";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { breadcrumbs, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/shared/json-ld";

interface PageProps {
  params: Promise<{ regionId: string }>;
}

interface RegionFighter {
  id: number;
  first_name: string;
  last_name: string;
  nickname: string | null;
  is_champion: boolean;
  profile_image: string | null;
}

/** Une région absente donne une page 404 ; une panne de la base reste une erreur. */
const loadRegion = cache(async (regionId: string) => {
  if (!/^\d{1,9}$/.test(regionId)) notFound();
  try {
    return await getRegionById(Number(regionId));
  } catch (error) {
    if (error instanceof Error && error.message === "Région non trouvée") notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const region = await loadRegion((await params).regionId);
  return pageMetadata({
    title: `Région de ${region.name}`,
    description: `Les lutteurs de la région de ${region.name} en lutte traditionnelle nigérienne.`,
    path: `/regions/${region.id}`,
    image: region.flag_image,
    portrait: true,
  });
}

export default async function RegionPage({ params }: PageProps) {
  const region = await loadRegion((await params).regionId);
  const fighters = (region.fighters ?? []) as RegionFighter[];

  return (
    <div className="space-y-8">
      <JsonLd
        items={[
          breadcrumbs({ name: "Régions", path: "/regions" }, { name: region.name, path: `/regions/${region.id}` }),
        ]}
      />
      <Link href="/regions" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Toutes les régions
      </Link>

      <header className="flex flex-col gap-5 rounded-xl border bg-card p-5 sm:flex-row sm:items-center sm:p-6">
        <RegionFlag name={region.name} image={region.flag_image} className="size-20" />
        <div className="min-w-0 space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{region.name}</h1>
          {region.description && <p className="text-muted-foreground">{region.description}</p>}
          {region.stadium_name && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0" aria-hidden /> {region.stadium_name}
            </p>
          )}
        </div>
      </header>

      <section aria-labelledby="lutteurs" className="space-y-4">
        <h2 id="lutteurs" className="text-xl font-semibold">Lutteurs ({fighters.length})</h2>
        {fighters.length === 0 ? (
          <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
            Aucun lutteur actif dans cette région.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {fighters.map((fighter) => (
              <li key={fighter.id}>
                <Link
                  href={`/fighters/${fighter.id}`}
                  className="flex h-full items-center gap-3 rounded-lg border bg-card p-3 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <Avatar className="size-11">
                    <AvatarImage src={fighter.profile_image ?? undefined} alt="" className="object-cover" />
                    <AvatarFallback>{(fighter.first_name || fighter.last_name || "?").charAt(0)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{fighter.first_name} {fighter.last_name}</span>
                    {fighter.nickname && (
                      <span className="block truncate text-sm text-muted-foreground">{fighter.nickname}</span>
                    )}
                  </span>
                  {fighter.is_champion && (
                    <Badge variant="secondary"><Trophy aria-hidden /> Champion</Badge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
