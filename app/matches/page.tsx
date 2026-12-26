import { Suspense } from "react";
import { MatchesBrowser } from "@/components/pages/matches/matches-browser";
import { PageHeader } from "@/components/pages/shared/page-header";
import { getMatchEditions } from "@/lib/server/public-pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Combats",
  description: "Combats de lutte traditionnelle au Niger : directs, programme et résultats, jour par jour.",
  path: "/matches",
});

export const revalidate = 60;

export default async function MatchesPage() {
  const editions = await getMatchEditions();

  return (
    <div className="space-y-6">
      <PageHeader title="Combats" description="Les directs, le programme et les résultats, jour par jour." />
      <Suspense>
        <MatchesBrowser editions={editions} />
      </Suspense>
    </div>
  );
}
