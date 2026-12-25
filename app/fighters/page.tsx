import type { Metadata } from "next";
import { FighterList } from "@/components/pages/fighters/fighter-list";
import { PageHeader } from "@/components/pages/shared/page-header";
import { getPublicFighters } from "@/lib/server/public-pages";

export const metadata: Metadata = {
  title: "Lutteurs",
  description: "Les lutteurs du Niger, région par région : combats, victoires et parcours.",
};

export const revalidate = 60;

export default async function FightersPage() {
  const fighters = await getPublicFighters();

  return (
    <div className="space-y-6">
      <PageHeader title="Lutteurs" description="Retrouvez un lutteur par son nom, son surnom ou sa région." />
      <FighterList fighters={fighters} />
    </div>
  );
}
