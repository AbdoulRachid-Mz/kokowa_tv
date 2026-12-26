// lib/analytics/periods.ts
// Jours calendaires au Niger (UTC+1 toute l'année), au format AAAA-MM-JJ.
// Partagé entre le serveur et la page d'administration.

const DAY_MS = 86_400_000;
const NIAMEY_OFFSET_MS = 3_600_000;

/** Actualisation d'un rapport qui contient aujourd'hui (page et cache du serveur). */
export const LIVE_REFRESH_S = 5;

/** Plus longue période affichable d'un coup. */
export const MAX_PERIOD_DAYS = 731;

export function niameyDay(date: Date = new Date()): string {
  return new Date(date.getTime() + NIAMEY_OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Nombre de jours de la période, bornes comprises. */
export function periodDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
}

export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export const PERIOD_PRESETS = [
  { id: "today", label: "Aujourd'hui" },
  { id: "7d", label: "7 derniers jours" },
  { id: "30d", label: "30 derniers jours" },
  { id: "month", label: "Ce mois" },
  { id: "last-month", label: "Mois dernier" },
  { id: "year", label: "Cette année" },
] as const;

export type PeriodPreset = (typeof PERIOD_PRESETS)[number]["id"];

export function presetPeriod(preset: PeriodPreset, today = niameyDay()): { from: string; to: string } {
  const monthStart = `${today.slice(0, 7)}-01`;
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "7d":
      return { from: addDays(today, -6), to: today };
    case "30d":
      return { from: addDays(today, -29), to: today };
    case "month":
      return { from: monthStart, to: today };
    case "last-month": {
      const to = addDays(monthStart, -1);
      return { from: `${to.slice(0, 7)}-01`, to };
    }
    case "year":
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
  }
}

export interface Breakdown {
  name: string;
  users: number;
}

export interface UsageReport {
  from: string;
  to: string;
  /** Totaux de la période ; `previous` = période de même durée juste avant. */
  current: PeriodTotals;
  previous: PeriodTotals;
  /** Utilisateurs actifs à ce jour, quelle que soit la période choisie. */
  now: { day: number; week: number; month: number; installs: number };
  /** Un point par jour, jours sans activité compris. */
  daily: { date: string; users: number; opens: number; newUsers: number }[];
  platforms: Breakdown[];
  versions: Breakdown[];
  countries: Breakdown[];
  generatedAt: string;
}

export interface PeriodTotals {
  users: number;
  newUsers: number;
  opens: number;
  loggedInUsers: number;
}
