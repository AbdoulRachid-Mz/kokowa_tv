// lib/mobile/legacy.ts
// Adaptateur entre les requêtes historiques (actions/mobile/*, qui renvoient
// { success, data | error }) et le contrat de l'API mobile v1.
//
// Les requêtes SQL ne sont pas réécrites : elles restent la source des données,
// utilisées aussi par le site public. La v1 en extrait les données, convertit
// les erreurs en ApiError et normalise chaque objet avec son schéma de contrat.

import type { ZodType, z } from "zod";
import { ApiError, type ApiErrorCode } from "@/lib/server/mobile-route";

interface LegacyResult {
  success?: boolean;
  data?: any;
  error?: { code?: number | string; message?: string } | string;
  message?: string;
}

/** Données d'un résultat historique, ou ApiError avec le bon code et statut. */
export function unwrap<T = any>(result: LegacyResult, notFoundCode: ApiErrorCode = "NOT_FOUND"): T {
  if (result?.success) return result.data as T;

  const error = typeof result?.error === "object" ? result.error : undefined;
  const message =
    error?.message ||
    (typeof result?.error === "string" ? result.error : undefined) ||
    result?.message ||
    "Erreur";
  const status = Number(error?.code) || 500;

  if (status === 404) throw ApiError.notFound(notFoundCode, message);
  if (status === 400 || status === 422) throw ApiError.badRequest(message);
  if (status === 401) throw new ApiError("UNAUTHORIZED", message, 401);
  if (status === 403) throw new ApiError("FORBIDDEN", message, 403);
  if (status === 409) throw new ApiError("CONFLICT", message, 409);
  throw new Error(`Requête mobile en échec (${status}) : ${message}`);
}

/**
 * Pagination historique -> méta v1.
 * Accepte { page, limit, total, hasNext } et { total, limit, offset, hasMore }.
 */
export function pageMetaFrom(pagination: any, fallback: { page?: number; limit?: number; total?: number } = {}) {
  const limit = Number(pagination?.limit ?? fallback.limit ?? 20);
  const total = Number(pagination?.total ?? fallback.total ?? 0);
  const page =
    pagination?.page != null
      ? Number(pagination.page)
      : pagination?.offset != null
        ? Math.floor(Number(pagination.offset) / Math.max(limit, 1)) + 1
        : Number(fallback.page ?? 1);
  const hasMore = Boolean(pagination?.hasNext ?? pagination?.hasMore ?? page * limit < total);
  return { page, limit, total, hasMore };
}

const isProd = process.env.NODE_ENV === "production";

/**
 * Normalise une valeur avec son schéma de contrat (compteurs texte -> nombre…).
 * En développement et en test, un écart au contrat lève une erreur pour être
 * corrigé tout de suite ; en production il est journalisé et la donnée part
 * telle quelle, pour ne jamais priver l'app d'une réponse.
 */
export function toDto<S extends ZodType>(schema: S, value: unknown, label: string): z.infer<S> {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data as z.infer<S>;

  const issues = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`);
  if (!isProd) {
    throw new Error(`Réponse hors contrat (${label}) : ${issues.join(" ; ")}`);
  }
  console.warn(`[contrat mobile] ${label} hors contrat`, issues);
  return value as z.infer<S>;
}

export function toDtoList<S extends ZodType>(schema: S, values: unknown, label: string): z.infer<S>[] {
  return (Array.isArray(values) ? values : []).map((v, i) => toDto(schema, v, `${label}[${i}]`));
}

/** snake_case -> camelCase sur toutes les clés (objets imbriqués compris). */
export function camelizeKeys<T = any>(value: unknown): T {
  if (Array.isArray(value)) return value.map((v) => camelizeKeys(v)) as T;
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase()),
        camelizeKeys(v),
      ]),
    ) as T;
  }
  return value as T;
}
