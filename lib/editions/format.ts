import type { EditionTimeline } from "./current";

export const TIMELINE_LABELS: Record<EditionTimeline, string> = {
  live: "En direct",
  ongoing: "En cours",
  upcoming: "À venir",
  finished: "Terminée",
  unknown: "Date à venir",
};

const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** « 23–27 décembre 2026 » à partir de dates AAAA-MM-JJ. */
export function formatEditionDates(startDate: string | null, endDate: string | null): string | null {
  if (!startDate) return null;
  const start = new Date(`${startDate}T00:00:00Z`);
  return endDate && endDate !== startDate
    ? DAY.formatRange(start, new Date(`${endDate}T00:00:00Z`))
    : DAY.format(start);
}

/** « 47e édition », « 1re édition ». */
export const editionName = (number: number) => `${number}${number === 1 ? "re" : "e"} édition`;

/** « 1 lutteur », « 80 lutteurs ». */
export const plural = (count: number, word: string) =>
  `${count.toLocaleString("fr-FR")} ${word}${count > 1 ? "s" : ""}`;
