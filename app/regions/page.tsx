import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import { getRegions } from "@/actions/regions";
import { RegionFlag } from "@/components/pages/regions/region-flag";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Régions",
  description: "Les régions du Niger engagées dans la lutte traditionnelle et leurs lutteurs.",
  path: "/regions",
});

export const dynamic = "force-dynamic";

export default async function RegionsPage() {
  const { data: regions } = await getRegions({ limit: 0 });

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Régions</h1>
        <p className="text-muted-foreground">Choisissez une région pour découvrir ses lutteurs.</p>
      </header>

      {regions.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          Aucune région à afficher pour le moment.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {regions.map((region) => (
            <li key={region.id}>
              <Link
                href={`/regions/${region.id}`}
                className="group flex h-full items-center gap-4 rounded-xl border bg-card p-4 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <RegionFlag name={region.name} image={region.flag_image} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{region.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {region.total_fighters ?? 0} lutteur{(region.total_fighters ?? 0) > 1 ? "s" : ""}
                  </span>
                  {region.stadium_name && (
                    <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3 shrink-0" aria-hidden />
                      <span className="truncate">{region.stadium_name}</span>
                    </span>
                  )}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
