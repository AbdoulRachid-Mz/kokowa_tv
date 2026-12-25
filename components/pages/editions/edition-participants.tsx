import { FighterList } from "@/components/pages/fighters/fighter-list";
import type { PublicFighter } from "@/lib/server/public-pages";

export function EditionParticipants({ fighters }: { fighters: PublicFighter[] }) {
  if (fighters.length === 0) return null;
  return (
    <section aria-labelledby="participants" className="space-y-4">
      <h2 id="participants" className="text-xl font-bold tracking-tight sm:text-3xl">
        Lutteurs engagés
      </h2>
      <FighterList fighters={fighters} />
    </section>
  );
}
