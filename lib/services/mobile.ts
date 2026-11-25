// lib/services/mobile.ts
// Services de l'API mobile v1 : une fonction par ressource, appelée par une route
// fine (app/api/mobile/v1/**). Chaque fonction renvoie { data, meta?, cache? }
// conforme au contrat (lib/contracts/mobile.ts).
//
// Les données viennent des requêtes existantes (actions/mobile/*), partagées avec
// le site public ; ce fichier fixe ce que l'app reçoit, quelle que soit leur forme.

import * as C from "@/lib/contracts/mobile";
import { ApiError, type MobileResult } from "@/lib/server/mobile-route";
import { camelizeKeys, pageMetaFrom, toDto, toDtoList, unwrap } from "@/lib/mobile/legacy";

import { getMobileLatestEdition, getMobileEditionById } from "@/actions/mobile/editions";
import { getMobileEditionRegions } from "@/actions/mobile/getEditionRegions";
import { getMobileMatchById, getMobileMatchesBySubGroup } from "@/actions/mobile/matches";
import { getMobileFighterById, getMobileFighterMatches, getMobileFighters } from "@/actions/mobile/fighters";
import { getMobileRegionById2, getMobileRegions, getRegionMatches } from "@/actions/mobile/regions";
import { getMobileCompetitionById, getMobileCompetitions } from "@/actions/mobile/competitions";
import { getMobileAchievements } from "@/actions/mobile/achievements";
import { getArticleById, getArticles } from "@/actions/mobile/articles";
import { getMobileAdvertisementById, getMobileAdvertisements } from "@/actions/mobile/advertisements";
import { getMobileTransfers } from "@/actions/mobile/transfers";
import { getMobileTeamMembers } from "@/actions/mobile/teams";
import { getMobileRefereeById, getMobileReferees } from "@/actions/mobile/referees";
import { createMobileMessage, getMobileMessages } from "@/actions/mobile/messages";
import { createMobileInteraction, getMobileInteractions } from "@/actions/mobile/interactions";
import { getAppSettings } from "@/actions/mobile/app-settings";
import { getUserIdFromAuthId } from "@/actions/users";

/** Statuts pendant lesquels un combat bouge : ses réponses ne sont pas mises en cache. */
const LIVE_STATUSES = new Set(["live", "round_break", "reclamation"]);

/** Identifiant interne de l'utilisateur connecté (uid Firebase -> users.id). */
async function userIdOf(uid?: string) {
  return uid ? getUserIdFromAuthId(uid) : undefined;
}

// ─── Éditions ───────────────────────────────────────────────────────────────

export async function latestEdition(): Promise<MobileResult> {
  const data = unwrap(await getMobileLatestEdition(), "EDITION_NOT_FOUND");
  const edition = toDto(C.Edition, data.edition, "edition");
  return { data: edition, cache: edition.liveMatch ? "live" : undefined };
}

export async function edition(editionId: number): Promise<MobileResult> {
  const data = unwrap(await getMobileEditionById(editionId), "EDITION_NOT_FOUND");
  const edition = toDto(C.Edition, data.edition, "edition");
  return { data: edition, cache: edition.liveMatch ? "live" : undefined };
}

export async function editionStandings(editionId: number): Promise<MobileResult> {
  const data = unwrap(await getMobileEditionRegions(editionId), "EDITION_NOT_FOUND");
  return {
    data: toDto(C.EditionStandings, { edition: data.edition, regions: data.regions, fighters: data.fighters }, "standings"),
    meta: { summary: camelizeKeys(data.summary) },
  };
}

// ─── Combats ────────────────────────────────────────────────────────────────

export async function subGroupBoard(subGroupId: number, page: number, limit: number): Promise<MobileResult> {
  const data = unwrap(await getMobileMatchesBySubGroup(subGroupId, { page, limit }), "SUB_GROUP_NOT_FOUND");
  const board = toDto(
    C.SubGroupBoard,
    { subGroup: data.subGroup, liveMatch: data.liveMatch ?? null, matches: data.matches?.all ?? [] },
    "subGroupBoard",
  );
  return {
    data: board,
    meta: { ...pageMetaFrom(data.pagination, { page, limit }), summary: camelizeKeys(data.summary) },
    cache: board.liveMatch ? "live" : undefined,
  };
}

export async function match(matchId: number): Promise<MobileResult> {
  const data = unwrap(await getMobileMatchById(matchId), "MATCH_NOT_FOUND");
  const m = toDto(C.Match, data.match, "match");
  return { data: m, cache: LIVE_STATUSES.has(m.status) ? "live" : undefined };
}

// ─── Lutteurs ───────────────────────────────────────────────────────────────

export interface FighterListQuery {
  page: number;
  limit: number;
  search?: string;
  regionId?: number;
  isChampion?: boolean;
  isActive?: boolean;
  sortOrder?: "asc" | "desc";
  achievementFilter?: "champion" | "finalist" | "medalist" | "all";
}

export async function fighters(query: FighterListQuery, uid?: string): Promise<MobileResult> {
  const data = unwrap(await getMobileFighters({ ...query, userId: await userIdOf(uid) }));
  return {
    data: toDtoList(C.FighterSummary, data.fighters, "fighters"),
    meta: { ...pageMetaFrom(data.pagination, query), stats: data.stats },
  };
}

export async function fighter(fighterId: number, uid?: string): Promise<MobileResult> {
  const data = unwrap(await getMobileFighterById(fighterId, await userIdOf(uid)), "FIGHTER_NOT_FOUND");
  return { data: toDto(C.Fighter, data.fighter, "fighter") };
}

export async function fighterMatches(
  fighterId: number,
  q: { editionId?: number; page: number; limit: number; allEditions?: boolean },
): Promise<MobileResult> {
  const data = unwrap(
    await getMobileFighterMatches(fighterId, q.editionId, { page: q.page, limit: q.limit, all: q.allEditions }),
    "FIGHTER_NOT_FOUND",
  );
  return {
    data: toDtoList(C.Match, data.matches?.all, "fighterMatches"),
    meta: { ...pageMetaFrom(data.pagination, q), summary: data.summary },
  };
}

// ─── Régions ────────────────────────────────────────────────────────────────

export async function regions(): Promise<MobileResult> {
  const data = unwrap(await getMobileRegions());
  return { data: toDtoList(C.RegionSummary, data.regions, "regions"), cache: "static" };
}

export async function region(regionId: number, uid?: string): Promise<MobileResult> {
  const data = unwrap(await getMobileRegionById2(regionId, await userIdOf(uid)), "REGION_NOT_FOUND");
  return { data: toDto(C.Region, data.region, "region") };
}

export async function regionMatches(
  regionId: number,
  q: { editionId?: number; page: number; limit: number; allEditions?: boolean },
): Promise<MobileResult> {
  const data = unwrap(
    await getRegionMatches(regionId, q.editionId, { page: q.page, limit: q.limit, all: q.allEditions }),
    "REGION_NOT_FOUND",
  );
  return {
    data: toDtoList(C.Match, data.matches?.all, "regionMatches"),
    meta: { ...pageMetaFrom(data.pagination, q), summary: data.summary },
  };
}

// ─── Compétitions, palmarès ─────────────────────────────────────────────────

export async function competitions(withEditions: boolean): Promise<MobileResult> {
  const data = unwrap(await getMobileCompetitions(withEditions));
  return { data: toDtoList(C.Competition, data.competitions, "competitions"), cache: "static" };
}

export async function competition(competitionId: number, withEditions: boolean): Promise<MobileResult> {
  const data = unwrap(await getMobileCompetitionById(competitionId, withEditions), "COMPETITION_NOT_FOUND");
  return { data: toDto(C.Competition, data.competition ?? data, "competition"), cache: "static" };
}

export async function achievements(filters: {
  editionId?: number;
  year?: number;
  entityType?: "fighter" | "region" | "others" | "all";
  type?: string;
  position?: string;
  limit?: number;
}): Promise<MobileResult> {
  const data = unwrap(await getMobileAchievements(filters as any));
  return { data: toDto(C.Achievements, data, "achievements"), cache: "static" };
}

// ─── Contenus ───────────────────────────────────────────────────────────────

export async function articles(
  q: { page: number; limit: number; type?: string; language?: "fr" | "ha" | "en"; search?: string },
  uid?: string,
): Promise<MobileResult> {
  const data = unwrap(
    await getArticles({ ...q, type: q.type as any, status: "published", userId: await userIdOf(uid) }),
  );
  return {
    data: toDtoList(C.Article, data.articles, "articles"),
    meta: pageMetaFrom(data.pagination, q),
    cache: "static",
  };
}

export async function article(articleId: number, uid?: string): Promise<MobileResult> {
  const data = unwrap(await getArticleById(articleId, await userIdOf(uid)), "ARTICLE_NOT_FOUND");
  return { data: toDto(C.Article, data.article ?? data, "article"), cache: "static" };
}

export async function advertisements(q: { position?: string; page: number; limit: number }): Promise<MobileResult> {
  const data = unwrap(
    await getMobileAdvertisements({ position: q.position as any, is_active: true, page: q.page, limit: q.limit }),
  );
  return { data: toDtoList(C.Advertisement, data.advertisements, "advertisements"), cache: "static" };
}

export async function advertisement(adId: number): Promise<MobileResult> {
  const data = unwrap(await getMobileAdvertisementById(adId), "NOT_FOUND");
  return { data: toDto(C.Advertisement, data.advertisement ?? data, "advertisement"), cache: "static" };
}

export async function transfers(q: {
  page: number;
  limit: number;
  fighterId?: number;
  regionId?: number;
  status?: string;
  search?: string;
}): Promise<MobileResult> {
  const data = unwrap(
    await getMobileTransfers({
      fighter_id: q.fighterId,
      region_id: q.regionId,
      status: q.status,
      search: q.search,
      limit: q.limit,
      offset: (q.page - 1) * q.limit,
    } as any),
  );
  return {
    data: toDtoList(C.Transfer, data.transfers, "transfers"),
    meta: pageMetaFrom(data.pagination, q),
  };
}

/** Équipe Kokowa TV : profil public seulement (l'e-mail et le téléphone ne sortent pas). */
export async function team(): Promise<MobileResult> {
  const data = unwrap(await getMobileTeamMembers());
  const members = camelizeKeys<any[]>(data.members ?? []).map((m) =>
    C.TeamMember.parse({
      id: m.id,
      firstName: m.firstName ?? "",
      lastName: m.lastName ?? "",
      role: m.role,
      bio: m.bio,
      profileImage: m.profileImage,
      department: m.department,
      specialization: m.specialization,
      quote: m.quote,
      isLead: m.isLead,
      expertise: m.expertise,
      languages: m.languages,
      socialLinks: m.socialLinks,
      yearsExperience: m.yearsExperience,
      projectsCount: m.projectsCount,
      joinedDate: m.joinedDate,
      achievements: m.achievements,
      badges: m.badges,
    }),
  );
  return { data: members, meta: { summary: camelizeKeys(data.summary) }, cache: "static" };
}

export async function referees(q: {
  page: number;
  limit: number;
  regionId?: number;
  search?: string;
  sortBy?: "experience" | "matches" | "name";
}): Promise<MobileResult> {
  const data = unwrap(await getMobileReferees({ ...q, isActive: true }));
  return {
    data: toDtoList(C.Referee, data.referees, "referees"),
    meta: { ...pageMetaFrom(data.pagination, q), summary: data.summary },
  };
}

export async function referee(refereeId: number): Promise<MobileResult> {
  const data = unwrap(await getMobileRefereeById(refereeId, { withRegion: true, withStatistics: true }), "NOT_FOUND");
  return { data: toDto(C.Referee, data.referee ?? data, "referee") };
}

// ─── Communauté (messages, « j'aime ») ──────────────────────────────────────

export type EntityType = "article" | "fighter" | "match" | "competition";

export async function messages(q: {
  entityType: EntityType;
  entityId: number;
  page: number;
  limit: number;
}): Promise<MobileResult> {
  const data = unwrap(await getMobileMessages(q));
  return {
    data: toDtoList(C.Message, data.messages, "messages"),
    meta: pageMetaFrom(data.pagination, q),
    cache: "live",
  };
}

/** Publier un message : l'auteur est TOUJOURS l'utilisateur du jeton vérifié. */
export async function postMessage(
  uid: string,
  body: { entityType: EntityType; entityId: number; content: string; parentMessageId?: number },
): Promise<MobileResult> {
  const data = unwrap(await createMobileMessage({ authId: uid, ...body }));
  return { data: toDto(C.Message, data.message ?? data, "message"), cache: "live" };
}

/** « J'aime » (bascule) : l'utilisateur est celui du jeton, jamais un id envoyé par l'app. */
export async function toggleLike(
  uid: string,
  body: { entityType: string; entityId: number },
): Promise<MobileResult> {
  const data = unwrap(
    await createMobileInteraction({ authId: uid, entityType: body.entityType, entityId: body.entityId, interactionType: "like" }),
  );
  return { data: camelizeKeys(data), cache: "live" };
}

export async function myInteractions(uid: string, q: { page: number; limit: number; entityType?: string }): Promise<MobileResult> {
  const data = unwrap(await getMobileInteractions({ authId: uid, interactionType: "like" as any, ...q }));
  return {
    data: camelizeKeys(data.interactions ?? data.items ?? []),
    meta: pageMetaFrom(data.pagination, q),
    cache: "live",
  };
}

// ─── Réglages de l'app ──────────────────────────────────────────────────────

function settingValue(row: { setting_value: string; setting_type?: string }) {
  switch (row.setting_type) {
    case "boolean":
      return row.setting_value === "true";
    case "number":
      return Number(row.setting_value);
    case "json":
      try {
        return JSON.parse(row.setting_value);
      } catch {
        return null;
      }
    default:
      return row.setting_value;
  }
}

/**
 * Réglages PUBLICS uniquement (is_public), en objet camelCase typé, avec la
 * version minimale de l'app : en dessous, l'app demande une mise à jour.
 */
export async function appSettings(): Promise<MobileResult> {
  const rows = (await getAppSettings({ is_public: true } as any)) as any[];
  const values: Record<string, unknown> = {};
  for (const row of rows) {
    const key = String(row.setting_key).replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
    values[key] = settingValue(row);
  }
  return {
    data: toDto(
      C.AppSettings,
      {
        ...values,
        // Chaîne vide en base = aucune version minimale exigée
        minAppVersion: (values.minAppVersion as string) || null,
        latestAppVersion: (values.latestAppVersion as string) ?? null,
        isUnderMaintenance: values.isUnderMaintenance === true,
      },
      "settings",
    ),
    cache: "standard",
  };
}

export { ApiError };
