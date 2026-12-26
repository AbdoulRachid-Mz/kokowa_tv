import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMobileFighterById } from "@/actions/mobile/fighters";
import FighterProfilePage from "@/components/pages/fighters/fighter-profile-page";
import { JsonLd } from "@/components/shared/json-ld";
import { safeImageSrc } from "@/lib/safe-image-src";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";

interface PageProps {
  params: Promise<{ id: string }>;
}

/** Un lutteur absent ou masqué donne une page 404 ; une panne de la base reste une erreur. */
const loadFighter = cache(async (id: string) => {
  if (!/^\d{1,9}$/.test(id)) notFound();
  const result = await getMobileFighterById(Number(id));
  if (result.data) return result.data;
  if (result.error?.code === 404) notFound();
  throw new Error(result.error?.message);
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { fighter } = await loadFighter((await params).id);
  const name = `${fighter.firstName} ${fighter.lastName}`.trim();
  return pageMetadata({
    title: name,
    description: `${name}${fighter.regionName ? `, région de ${fighter.regionName}` : ""} : combats, victoires et parcours en lutte traditionnelle.`,
    path: `/fighters/${fighter.id}`,
    image: fighter.profileImage,
    portrait: true,
  });
}

export default async function FighterPage({ params }: PageProps) {
  const data = await loadFighter((await params).id);
  const { fighter } = data;
  const name = `${fighter.firstName} ${fighter.lastName}`.trim();
  const path = `/fighters/${fighter.id}`;
  const image = safeImageSrc(fighter.profileImage, "");

  return (
    <>
      <JsonLd
        items={[
          breadcrumbs({ name: "Lutteurs", path: "/fighters" }, { name, path }),
          {
            "@type": "Person",
            name,
            alternateName: fighter.nickname || undefined,
            jobTitle: "Lutteur",
            image: image ? absoluteUrl(image) : undefined,
            url: absoluteUrl(path),
          },
        ]}
      />
      <FighterProfilePage fighterId={fighter.id} initialData={data} />
    </>
  );
}
