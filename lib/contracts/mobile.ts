// lib/contracts/mobile.ts
// Contrat de l'API mobile v1 : ce que l'app Flutter reçoit, ressource par ressource.
//
// Règles (voir docs/API_MOBILE.md) :
// - clés en camelCase, identifiants numériques, dates en chaîne ISO 8601 ;
// - compteurs toujours en nombre (PostgreSQL renvoie COUNT en texte : on convertit) ;
// - un champ peut être ajouté dans /v1, jamais renommé ni retiré.
//
// Les objets sont « ouverts » (looseObject) : un champ supplémentaire passe sans
// erreur, mais chaque champ listé ici est garanti et typé. Ces schémas servent à
// la fois à normaliser les réponses (DTO), aux tests de contrat et à la doc.

import { z } from "zod";

const id = z.number().int();
const text = z.string();
const optText = z.string().nullish();
/** Nombre reçu en nombre ou en texte (COUNT PostgreSQL), toujours renvoyé en nombre. */
const count = z.coerce.number();
const optCount = z.coerce.number().nullish();
const isoDate = z.string(); // ISO 8601 (date ou date-heure)
const optDate = isoDate.nullish();

export const MatchStatus = z.enum([
  "scheduled",
  "live",
  "round_break",
  "reclamation",
  "completed",
  "cancelled",
  "postponed",
]);

// ─── Lutteurs ───────────────────────────────────────────────────────────────

export const FighterSummary = z.looseObject({
  id,
  firstName: text,
  lastName: text,
  nickname: optText,
  profileImage: optText,
  regionId: id.nullish(),
  regionName: optText,
  isChampion: z.boolean().nullish(),
  isActive: z.boolean().nullish(),
  likes: optCount,
});

export const Fighter = FighterSummary.extend({
  birthDate: optDate,
  birthPlace: optText,
  height: z.union([z.string(), z.number()]).nullish(),
  weight: z.union([z.string(), z.number()]).nullish(),
  debutYear: z.number().int().nullish(),
  stats: z.looseObject({}).nullish(),
  achievements: z.array(z.looseObject({})).nullish(),
  transfers: z.array(z.looseObject({})).nullish(),
  editions: z.array(z.looseObject({})).nullish(),
});

// ─── Combats ────────────────────────────────────────────────────────────────

export const MatchFighter = z.looseObject({
  id,
  firstName: text,
  lastName: text,
  nickname: optText,
  profileImage: optText,
  regionName: optText,
});

export const MatchCard = z.looseObject({
  fighterId: id.nullish(),
});

export const Match = z.looseObject({
  id,
  matchNumber: z.number().int().nullish(),
  status: MatchStatus,
  startTime: optDate,
  totalDuration: optText,
  breakCount: optCount,
  videoUrl: optText,
  subGroupId: id.nullish(),
  editionId: id.nullish(),
  fighters: z.looseObject({
    fighter1: MatchFighter.nullish(),
    fighter2: MatchFighter.nullish(),
  }),
  result: z.looseObject({ winnerId: id.nullish(), loserId: id.nullish() }).nullish(),
  allCards: z.array(MatchCard).nullish(),
});

export const SubGroup = z.looseObject({
  id,
  name: text,
  status: optText,
  isCompleted: z.boolean().nullish(),
  region1Id: id.nullish(),
  region2Id: id.nullish(),
  region1Name: optText,
  region2Name: optText,
});

/** Tableau d'un sous-groupe : son en-tête, le combat en cours et la liste. */
export const SubGroupBoard = z.looseObject({
  subGroup: SubGroup,
  liveMatch: Match.nullish(),
  matches: z.array(Match),
});

// ─── Éditions ───────────────────────────────────────────────────────────────

export const Edition = z.looseObject({
  id,
  editionNumber: z.number().int().nullish(),
  year: z.number().int().nullish(),
  theme: optText,
  regionName: optText,
  startDate: optDate,
  endDate: optDate,
  phases: z.array(z.looseObject({})).nullish(),
  liveMatch: Match.nullish(),
  liveUrl: optText,
  liveTitle: optText,
  liveStartedAt: optDate,
  /** État aujourd'hui (heure du Niger) : live, ongoing, upcoming, finished, unknown. */
  currentStatus: z.enum(["live", "ongoing", "upcoming", "finished", "unknown"]).nullish(),
});

export const EditionRegionStanding = z.looseObject({
  regionId: id,
  regionName: text,
  regionCode: optText,
  flagImage: optText,
  isEliminated: z.boolean().nullish(),
  rank: z.number().int().nullish(),
});

export const EditionFighterStanding = z.looseObject({
  fighterId: id,
  firstName: text,
  lastName: text,
  regionId: id.nullish(),
  regionName: optText,
  totalMatches: count,
  wins: count,
  losses: count,
  draws: optCount,
  yellowCards: optCount,
  redCards: optCount,
  winRate: optCount,
});

export const EditionStandings = z.looseObject({
  edition: z.looseObject({
    id,
    totalRegions: optCount,
    totalFighters: optCount,
    totalUnbeatenFighters: optCount,
  }),
  regions: z.array(EditionRegionStanding),
  fighters: z.array(EditionFighterStanding),
});

// ─── Régions ────────────────────────────────────────────────────────────────

export const RegionSummary = z.looseObject({
  id,
  name: text,
  code: optText,
  flagImage: optText,
});

export const Region = RegionSummary.extend({
  stadiumName: optText,
  totalFighters: optCount,
  totalChampions: optCount,
  likes: optCount,
  isMyFavorite: z.boolean().nullish(),
});

// ─── Compétitions, palmarès ─────────────────────────────────────────────────

export const Competition = z.looseObject({
  id,
  name: text,
  status: optText,
  totalEditions: optCount,
  editions: z.array(z.looseObject({})).nullish(),
});

export const Achievements = z.looseObject({
  competition: z.array(z.looseObject({})),
  others: z.array(z.looseObject({})),
});

// ─── Contenus ───────────────────────────────────────────────────────────────

export const Article = z.looseObject({
  id,
  title: text,
  type: optText,
  excerpt: optText,
  featuredImage: optText,
  publishedAt: optDate,
  viewCount: optCount,
  shareCount: optCount,
  likes: optCount,
});

export const Advertisement = z.looseObject({
  id,
  title: text,
  media: optText,
  linkUrl: optText,
  position: optText,
});

export const Transfer = z.looseObject({
  id,
  transferDate: optDate,
  status: optText,
  fighter: z.looseObject({}).nullish(),
  fromRegion: z.looseObject({}).nullish(),
  toRegion: z.looseObject({}).nullish(),
});

export const Referee = z.looseObject({
  id,
  firstName: text,
  lastName: text,
  profileImage: optText,
  isActive: z.boolean().nullish(),
  matchesCount: optCount,
});

export const Message = z.looseObject({
  id,
  content: text,
  entityType: text,
  entityId: id,
  likeCount: optCount,
  createdAt: isoDate,
  author: z.looseObject({}).nullish(),
});

/** Membre de l'équipe : profil public uniquement (jamais d'e-mail ni de téléphone). */
export const TeamMember = z.object({
  id,
  firstName: text,
  lastName: text,
  role: optText,
  bio: optText,
  profileImage: optText,
  department: optText,
  specialization: optText,
  quote: optText,
  isLead: z.boolean().nullish(),
  expertise: z.array(z.string()).nullish(),
  languages: z.array(z.string()).nullish(),
  socialLinks: z.record(z.string(), z.unknown()).nullish(),
  yearsExperience: optCount,
  projectsCount: optCount,
  joinedDate: optDate,
  // Texte simple ou objet { name, icon… } selon la saisie dans l'admin
  achievements: z.array(z.unknown()).nullish(),
  badges: z.array(z.unknown()).nullish(),
});

/** Réglages publics de l'app, en objet clé -> valeur typée. */
export const AppSettings = z.looseObject({
  minAppVersion: optText,
  latestAppVersion: optText,
  isUnderMaintenance: z.boolean(),
});

// ─── Méta ───────────────────────────────────────────────────────────────────

export const PageMeta = z.looseObject({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  hasMore: z.boolean(),
});

export type FighterDto = z.infer<typeof Fighter>;
export type MatchDto = z.infer<typeof Match>;
export type EditionDto = z.infer<typeof Edition>;
export type RegionDto = z.infer<typeof Region>;
export type TeamMemberDto = z.infer<typeof TeamMember>;
export type AppSettingsDto = z.infer<typeof AppSettings>;

// ─── Mesure d'usage ─────────────────────────────────────────────────────────

/** Corps de POST /analytics/open : ouverture anonyme de l'app. */
export const AppOpenBody = z.object({
  /** UUID créé au premier lancement et gardé par l'app ; aucun lien avec le compte. */
  installId: z.uuid(),
  platform: z.enum(["android", "ios", "other"]),
  appVersion: z.string().regex(/^[0-9A-Za-z.+_-]{1,20}$/).optional(),
  isLoggedIn: z.boolean().optional(),
});
