// lib/achievements.ts
import { Fighter, Region, CompetitionEdition } from "@/types";

export interface AchievementData {
  fighter?: Fighter;
  region?: Region;
  edition?: CompetitionEdition & {
    competition?: { name: string };
    stadium_name?: string;
  };
  year?: number;
  position?: string;
  type?: string;
  title?: string;
}

/** Distinctions remises en marge de la compétition : elles ne font pas un champion. */
const SIDE_CONTESTS: Record<string, string> = {
  kirari: "au concours Kirari",
  "fair-play": "au prix du fair-play",
  point: "au classement des points",
  walki: "au concours Walki",
  dance: "au concours de danse",
  tchali_tchali: "au concours Tchali tchali",
  best_beaten: "au prix du meilleur combat",
};

export function getPositionLabel(position: string) {
  const positions: Record<string, { label: string; icon: string }> = {
    "1st": { label: "1ère place", icon: "🥇" },
    "2nd": { label: "2ème place", icon: "🥈" },
    "3rd": { label: "3ème place", icon: "🥉" },
    finalist: { label: "Finaliste", icon: "🏆" },
    semifinalist: { label: "Demi-finaliste", icon: "🎯" },
    quarterfinalist: { label: "Quart-de-finaliste", icon: "⭐" },
  };
  return positions[position] || { label: position, icon: "🏅" };
}

export function generateAchievementDescription(data: AchievementData): string {
  const { fighter, region, edition, year, position, type } = data;

  const parts: string[] = [];

  if (fighter) {
    let fighterName = `${fighter.first_name} ${fighter.last_name}`;
    if (fighter.nickname) {
      fighterName += ` dit (${fighter.nickname})`;
    }
    parts.push(fighterName);
  }

  if (region) {
    parts.push(`de la région ${region.name}`);
  }

  parts.push("a obtenu");

  if (position) {
    const posData = getPositionLabel(position);
    parts.push(`${posData.icon} ${posData.label}`);
  }

  const contest = type ? SIDE_CONTESTS[type] : undefined;
  const competition = edition?.competition?.name
    ? edition.competition.name +
      (edition.edition_number ? ` - Édition ${edition.edition_number}` : "")
    : "";

  if (contest) {
    parts.push(contest);
    if (competition) parts.push(`(${competition})`);
  } else {
    parts.push("en");
    if (competition) parts.push(competition);
  }

  if (year) {
    parts.push(`en ${year}`);
  }

  return parts.join(" ") + ".";
}
