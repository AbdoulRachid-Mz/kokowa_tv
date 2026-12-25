import Image from "next/image";
import Link from "next/link";
import type { HomeTopFighter } from "@/lib/server/home-data";
import { SectionHeading } from "./section-heading";

export function TopFightersSection({ fighters }: { fighters: HomeTopFighter[] }) {
  if (fighters.length === 0) return null;

  return (
    <section aria-labelledby="lutteurs">
      <SectionHeading
        id="lutteurs"
        title="Les lutteurs en forme"
        description="Le plus de victoires dans l'édition."
        link={{ href: "/fighters", label: "Tous les lutteurs" }}
      />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {fighters.map((fighter) => (
          <li key={fighter.id}>
            <Link
              href={`/fighters/${fighter.id}`}
              className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-xl bg-neutral-900 p-3 text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:p-4"
            >
              {fighter.image ? (
                <Image
                  src={fighter.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="-z-20 object-cover object-top transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
              ) : (
                <span
                  className="absolute inset-0 -z-20 flex items-center justify-center bg-gradient-to-br from-orange-700 to-orange-950 pb-10 text-6xl font-black text-white/25"
                  aria-hidden
                >
                  {fighter.name.charAt(0)}
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-black/90 to-transparent" />
              <span className="absolute left-2 top-2 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
                {fighter.wins} victoire{fighter.wins > 1 ? "s" : ""}
              </span>
              <span className="font-semibold leading-tight">{fighter.name}</span>
              {fighter.region && <span className="mt-0.5 text-sm text-white/80">{fighter.region}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
