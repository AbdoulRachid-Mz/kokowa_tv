import type { HomeData } from "@/lib/server/home-data";
import { CtaSection } from "./sections/cta-section";
import { HeroSection } from "./sections/hero-section";
import { LatestArticlesSection } from "./sections/latest-articles-section";
import { LiveMatchesSection } from "./sections/live-matches-section";
import { ResultsSection } from "./sections/results-section";
import { StandingsSection } from "./sections/standings-section";
import { TeamSection } from "./sections/team-section";
import { TopFightersSection } from "./sections/top-fighters-section";

export default function HomePage({ edition, regions, results, fighters, articles, team }: HomeData) {
  return (
    <div className="space-y-12 pb-12 sm:space-y-16">
      <HeroSection edition={edition} />
      <LiveMatchesSection />
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[3fr_2fr] lg:gap-8">
        <ResultsSection results={results} />
        {edition && <StandingsSection editionId={edition.id} regions={regions} />}
      </div>
      <TopFightersSection fighters={fighters} />
      <LatestArticlesSection articles={articles} />
      <TeamSection members={team} />
      <CtaSection />
    </div>
  );
}
