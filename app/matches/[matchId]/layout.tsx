import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getMatchTitle } from "@/lib/server/public-pages";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ matchId: string }>;
}

// La page est un composant client : son titre se définit ici.
export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { matchId } = await params;
  const title = /^\d{1,9}$/.test(matchId) ? await getMatchTitle(Number(matchId)) : null;
  if (!title) return { title: "Combat", robots: { index: false } };
  return pageMetadata({
    title,
    description: `${title} : déroulé, résultat et statistiques du combat.`,
    path: `/matches/${matchId}`,
  });
}

export default function MatchLayout({ children }: LayoutProps) {
  return children;
}
