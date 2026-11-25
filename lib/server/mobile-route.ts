// lib/server/mobile-route.ts
// Gestionnaire commun des routes de l'API mobile versionnée (/api/mobile/v1).
//
// Une route mobile ne contient que : la validation de l'entrée, l'appel d'un
// service et le retour d'un objet prévu pour l'app (DTO). Tout le reste
// (X-App-Id, CORS, limite de requêtes, mesure, cache, ETag, format des
// erreurs) est fait ici, de la même façon pour toutes les routes.
//
// Contrat de réponse (voir docs/API_MOBILE.md) :
//   succès : { data, meta? }
//   erreur : { error: { code, message, requestId, details? } }

import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z, ZodError, type ZodType } from "zod";
import { apiHandler, type ApiContext, type ApiHandlerOptions } from "./api-handler";
import { verifyFirebaseToken } from "./auth-middleware";

// ─── Erreurs ────────────────────────────────────────────────────────────────

/** Codes d'erreur stables, lus par l'app pour choisir le message à afficher. */
export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "MATCH_NOT_FOUND"
  | "EDITION_NOT_FOUND"
  | "FIGHTER_NOT_FOUND"
  | "REGION_NOT_FOUND"
  | "COMPETITION_NOT_FOUND"
  | "SUB_GROUP_NOT_FOUND"
  | "ARTICLE_NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL";

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  static notFound(code: ApiErrorCode, message: string) {
    return new ApiError(code, message, 404);
  }

  static badRequest(message: string, details?: unknown) {
    return new ApiError("BAD_REQUEST", message, 400, details);
  }
}

// ─── Cache ──────────────────────────────────────────────────────────────────

/** Politiques de cache nommées : une route choisit un niveau, pas une chaîne. */
export const CACHE = {
  /** Change rarement : régions, compétitions, palmarès, articles. */
  static: "public, s-maxage=300, stale-while-revalidate=600",
  /** Change pendant un tournoi : éditions, lutteurs, listes de combats. */
  standard: "public, s-maxage=60, stale-while-revalidate=300",
  /** État en cours : le direct passe par Firebase, l'API ne doit pas le figer. */
  live: "no-store",
} as const;

export type CachePolicy = keyof typeof CACHE;

// ─── Route ──────────────────────────────────────────────────────────────────

export interface MobileResult<T = unknown> {
  data: T;
  meta?: Record<string, unknown>;
  /** Surcharge ponctuelle de la politique de cache (ex. combat en cours -> live). */
  cache?: CachePolicy;
}

export interface MobileRouteContext<P, Q> {
  request: NextRequest;
  params: P;
  query: Q;
  requestId: string;
  appVersion?: string;
  /** Utilisateur Firebase vérifié (routes avec auth: true). */
  user?: ApiContext["firebaseUser"];
}

export interface MobileRouteOptions<P extends ZodType, Q extends ZodType> {
  /** Schéma des paramètres de chemin (ex. { matchId }). */
  params?: P;
  /** Schéma des paramètres de requête (ex. { page, limit }). */
  query?: Q;
  /** Politique de cache des réponses réussies (défaut : standard). */
  cache?: CachePolicy;
  /**
   * Authentification par ID token Firebase (Authorization: Bearer) :
   * true = obligatoire, "optional" = utilisée si présente (contenu personnalisé),
   * false/absent = route publique. Une réponse personnalisée n'est jamais mise en cache.
   */
  auth?: boolean | "optional";
  methods?: string[];
  rateLimit?: ApiHandlerOptions["rateLimit"];
}

const EmptySchema = z.object({});

/**
 * Déclare une route de l'API mobile v1.
 *
 * @example
 * export const GET = mobileRoute(
 *   async ({ params }) => ({ data: await getMatch(params.matchId) }),
 *   { params: z.object({ matchId: zId }), cache: "live" },
 * );
 */
export function mobileRoute<P extends ZodType = typeof EmptySchema, Q extends ZodType = typeof EmptySchema>(
  handler: (ctx: MobileRouteContext<z.infer<P>, z.infer<Q>>) => Promise<MobileResult>,
  options: MobileRouteOptions<P, Q> = {},
) {
  const { cache = "standard", auth = false, methods = ["GET"], rateLimit } = options;

  return (request: NextRequest, context: ApiContext) =>
    apiHandler(
      request,
      context,
      async (req, ctx) => {
        const requestId = ctx.requestId ?? "unknown";
        try {
          const rawParams = ctx.params ? await ctx.params : {};
          const params = (options.params ?? EmptySchema).parse(rawParams) as z.infer<P>;
          const query = (options.query ?? EmptySchema).parse(
            Object.fromEntries(new URL(req.url).searchParams),
          ) as z.infer<Q>;

          // Auth facultative : un jeton présent doit être valide, sinon 401
          let user = ctx.firebaseUser;
          if (auth === "optional" && req.headers.get("authorization")?.startsWith("Bearer ")) {
            const verified = await verifyFirebaseToken(req);
            if (!verified.user) {
              throw new ApiError("UNAUTHORIZED", verified.error || "Jeton invalide", 401);
            }
            user = verified.user;
          }

          const result = await handler({
            request: req,
            params,
            query,
            requestId,
            appVersion: ctx.appVersion,
            user,
          });

          return jsonWithEtag(
            req,
            result.meta ? { data: result.data, meta: result.meta } : { data: result.data },
            user ? "private, no-store" : CACHE[result.cache ?? cache],
          );
        } catch (error) {
          return errorResponse(error, requestId, req);
        }
      },
      {
        requireAuth: auth === true,
        allowedMethods: methods,
        rateLimit,
        errorFormat: "v1",
      },
    );
}

// ─── Réponses ───────────────────────────────────────────────────────────────

/**
 * Réponse JSON avec ETag : si l'app renvoie le même ETag (If-None-Match),
 * on répond 304 sans corps, ce qui économise le réseau mobile.
 */
export function jsonWithEtag(request: NextRequest, body: unknown, cacheControl: string): Response {
  const json = JSON.stringify(body);
  const etag = `W/"${createHash("sha1").update(json).digest("base64url")}"`;
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": cacheControl,
    ETag: etag,
  };

  if (request.method === "GET" && request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(json, { status: 200, headers });
}

/** Convertit n'importe quelle erreur en réponse v1, sans fuite de détail technique. */
export function errorResponse(error: unknown, requestId: string, request?: NextRequest): Response {
  const headers = { "Cache-Control": "no-store" };

  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          requestId,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      },
      { status: error.status, headers },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Paramètres invalides",
          requestId,
          details: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        },
      },
      { status: 400, headers },
    );
  }

  console.error("Erreur inattendue API mobile v1", {
    requestId,
    path: request?.nextUrl.pathname,
    error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
  });
  return NextResponse.json(
    { error: { code: "INTERNAL", message: "Erreur serveur interne", requestId } },
    { status: 500, headers },
  );
}

// ─── Schémas réutilisables ──────────────────────────────────────────────────

/** Identifiant numérique positif reçu en texte (chemin ou requête). */
export const zId = z.coerce.number().int().positive();

/** Pagination standard : page >= 1, limit entre 1 et 50. */
export const zPagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

/** Lit le corps JSON d'une requête et le valide ; corps invalide = VALIDATION_ERROR. */
export async function readJsonBody<S extends ZodType>(request: NextRequest, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw ApiError.badRequest("Corps JSON attendu");
  }
  return schema.parse(body) as z.infer<S>;
}

/** Méta de pagination renvoyée avec chaque liste. */
export function pageMeta(page: number, limit: number, total: number) {
  return { page, limit, total, hasMore: page * limit < total };
}
