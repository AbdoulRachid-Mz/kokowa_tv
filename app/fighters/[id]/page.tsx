import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FighterProfilePage from "@/components/pages/fighters/fighter-profile-page";
import { getFighterTitle } from "@/lib/server/public-pages";

interface PageProps {
  params: Promise<{ id: string }>;
}

const isId = (id: string) => /^\d{1,9}$/.test(id);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const fighter = isId(id) ? await getFighterTitle(Number(id)) : null;
  if (!fighter) return { title: "Lutteur introuvable" };
  return {
    title: fighter.name,
    description: `${fighter.name}${fighter.region ? `, région de ${fighter.region}` : ""} : combats, victoires et parcours en lutte traditionnelle.`,
  };
}

export default async function FighterPage({ params }: PageProps) {
  const { id } = await params;
  if (!isId(id)) notFound();
  return <FighterProfilePage fighterId={Number(id)} />;
}
