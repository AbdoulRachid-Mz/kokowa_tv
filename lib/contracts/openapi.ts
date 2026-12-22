// lib/contracts/openapi.ts
// Description OpenAPI 3.1 de l'API mobile v1, générée depuis les contrats Zod :
// la documentation ne peut pas diverger du code qui valide les réponses.

import { z } from "zod";
import * as C from "./mobile";

type Op = {
  summary: string;
  data: z.ZodType;
  auth?: "required" | "optional";
  paginated?: boolean;
  params?: string[];
  query?: string[];
  method?: "get" | "post";
  body?: z.ZodType;
};

const ops: Record<string, Op> = {
  "/editions/latest": { summary: "Édition en cours", data: C.Edition },
  "/editions/{editionId}": { summary: "Détail d'une édition", data: C.Edition, params: ["editionId"] },
  "/editions/{editionId}/standings": { summary: "Classement régions et lutteurs", data: C.EditionStandings, params: ["editionId"] },
  "/sub-groups/{subGroupId}/matches": { summary: "Tableau d'un sous-groupe", data: C.SubGroupBoard, params: ["subGroupId"], paginated: true },
  "/matches/{matchId}": { summary: "Détail d'un combat", data: C.Match, params: ["matchId"] },
  "/fighters": { summary: "Lutteurs", data: C.FighterSummary.array(), paginated: true, auth: "optional", query: ["search", "regionId", "isChampion", "isActive", "sortOrder", "achievementFilter"] },
  "/fighters/{fighterId}": { summary: "Fiche d'un lutteur", data: C.Fighter, params: ["fighterId"], auth: "optional" },
  "/fighters/{fighterId}/matches": { summary: "Combats d'un lutteur", data: C.Match.array(), params: ["fighterId"], paginated: true, query: ["editionId", "allEditions"] },
  "/regions": { summary: "Régions", data: C.RegionSummary.array() },
  "/regions/{regionId}": { summary: "Fiche d'une région", data: C.Region, params: ["regionId"], auth: "optional" },
  "/regions/{regionId}/matches": { summary: "Combats d'une région", data: C.Match.array(), params: ["regionId"], paginated: true, query: ["editionId", "allEditions"] },
  "/competitions": { summary: "Compétitions", data: C.Competition.array(), query: ["withEditions"] },
  "/competitions/{competitionId}": { summary: "Détail d'une compétition", data: C.Competition, params: ["competitionId"], query: ["withEditions"] },
  "/achievements": { summary: "Palmarès", data: C.Achievements, query: ["editionId", "year", "entityType", "type", "position", "limit"] },
  "/articles": { summary: "Articles publiés", data: C.Article.array(), paginated: true, auth: "optional", query: ["type", "language", "search"] },
  "/articles/{articleId}": { summary: "Détail d'un article", data: C.Article, params: ["articleId"], auth: "optional" },
  "/ads": { summary: "Publicités actives", data: C.Advertisement.array(), paginated: true, query: ["position"] },
  "/ads/{adId}": { summary: "Détail d'une publicité", data: C.Advertisement, params: ["adId"] },
  "/transfers": { summary: "Transferts", data: C.Transfer.array(), paginated: true, query: ["fighterId", "regionId", "status", "search"] },
  "/team": { summary: "Équipe Kokowa TV", data: C.TeamMember.array() },
  "/referees": { summary: "Arbitres actifs", data: C.Referee.array(), paginated: true, query: ["regionId", "search", "sortBy"] },
  "/referees/{refereeId}": { summary: "Fiche d'un arbitre", data: C.Referee, params: ["refereeId"] },
  "/messages": { summary: "Messages d'un contenu", data: C.Message.array(), paginated: true, query: ["entityType", "entityId"] },
  "/settings": { summary: "Réglages publics et version minimale de l'app", data: C.AppSettings },
};

const posts: Record<string, Op> = {
  "/analytics/open": {
    summary: "Signaler l'ouverture de l'app (anonyme)",
    method: "post",
    data: z.object({ accepted: z.boolean() }),
    body: C.AppOpenBody,
  },
  "/messages": {
    summary: "Publier un message",
    method: "post",
    auth: "required",
    data: C.Message,
    body: z.object({
      entityType: z.enum(["article", "fighter", "match", "competition"]),
      entityId: z.number().int(),
      content: z.string().max(2000),
      parentMessageId: z.number().int().optional(),
    }),
  },
  "/me/likes": {
    summary: "Ajouter / retirer un « j'aime »",
    method: "post",
    auth: "required",
    data: z.looseObject({}),
    body: z.object({ entityType: z.string(), entityId: z.number().int() }),
  },
};

const schema = (s: z.ZodType) => z.toJSONSchema(s, { io: "output", unrepresentable: "any" });

const ErrorBody = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "object",
      required: ["code", "message", "requestId"],
      properties: {
        code: { type: "string", examples: ["NOT_FOUND", "MATCH_NOT_FOUND", "VALIDATION_ERROR", "UNAUTHORIZED", "INTERNAL"] },
        message: { type: "string" },
        requestId: { type: "string" },
        details: {},
      },
    },
  },
};

function operation(op: Op) {
  const parameters = [
    ...(op.params ?? []).map((name) => ({ name, in: "path", required: true, schema: { type: "integer", minimum: 1 } })),
    ...(op.paginated
      ? [
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 50, default: 20 } },
        ]
      : []),
    ...(op.query ?? []).map((name) => ({ name, in: "query", schema: {} })),
  ];
  return {
    summary: op.summary,
    ...(op.auth ? { security: op.auth === "required" ? [{ firebase: [] }] : [{}, { firebase: [] }] } : {}),
    parameters,
    ...(op.body ? { requestBody: { required: true, content: { "application/json": { schema: schema(op.body) } } } } : {}),
    responses: {
      "200": {
        description: "Succès",
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["data"],
              properties: {
                data: schema(op.data),
                ...(op.paginated ? { meta: schema(C.PageMeta) } : {}),
              },
            },
          },
        },
      },
      "304": { description: "Inchangé depuis l'ETag envoyé (If-None-Match)" },
      "400": { description: "Paramètres invalides", content: { "application/json": { schema: ErrorBody } } },
      "404": { description: "Ressource introuvable", content: { "application/json": { schema: ErrorBody } } },
      "500": { description: "Erreur serveur", content: { "application/json": { schema: ErrorBody } } },
    },
  };
}

export function buildMobileOpenApi() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const [path, op] of Object.entries(ops)) paths[path] = { get: operation(op) };
  for (const [path, op] of Object.entries(posts)) paths[path] = { ...(paths[path] ?? {}), post: operation(op) };

  return {
    openapi: "3.1.0",
    info: {
      title: "Kokowa TV — API mobile",
      version: "1.0.0",
      description:
        "Toutes les requêtes portent X-App-Id et X-App-Version. Succès : { data, meta? }. " +
        "Erreur : { error: { code, message, requestId } }. Voir docs/API_MOBILE.md.",
    },
    servers: [{ url: "/api/mobile/v1" }],
    components: {
      securitySchemes: { firebase: { type: "http", scheme: "bearer", bearerFormat: "Firebase ID token" } },
    },
    paths,
  };
}
