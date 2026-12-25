import type { Metadata } from "next";
import { getMatchTitle } from "@/lib/server/public-pages";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ matchId: string }>;
}

// La page est un composant client : son titre se définit ici.
export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { matchId } = await params;
  const title = /^\d{1,9}$/.test(matchId) ? await getMatchTitle(Number(matchId)) : null;
  return {
    title: title ?? "Combat",
    description: title ? `${title} : déroulé, résultat et statistiques du combat.` : undefined,
  };
}

export default function MatchLayout({ children }: LayoutProps) {
  return children;
}
