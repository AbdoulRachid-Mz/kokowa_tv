// lib/server/public-cache.ts
//
// Cache des anciennes routes /api/mobile, celles que l'app installée appelle.
// Le CDN répond à la place du serveur et de la base quand des milliers de
// téléphones demandent la même chose.
import type { NextRequest } from "next/server";
import { CACHE } from "./mobile-route";

const POLICIES = {
  static: CACHE.static,
  standard: CACHE.standard,
  /** Combat terminé : une correction du résultat est visible en 30 s. */
  finished: "public, s-maxage=30",
  /** Réglages de l'app : une maintenance s'applique en 30 s au plus. */
  settings: "public, s-maxage=30",
  /** Édition avec un combat en cours : très demandée, donc 5 s au plus. */
  liveSummary: "public, s-maxage=5",
  live: CACHE.live,
} as const;

/** Paramètres qui rendent la réponse propre à une personne (« j'aime »…). */
const PERSONAL_PARAMS = ["authId", "userId"];

/** En-têtes d'une réponse RÉUSSIE ; jamais de cache partagé si elle est personnelle. */
export function cacheHeaders(request: NextRequest, policy: keyof typeof POLICIES): Record<string, string> {
  const { searchParams } = new URL(request.url);
  const personal = PERSONAL_PARAMS.some((name) => searchParams.has(name));
  return { "Cache-Control": personal ? "private, no-store" : POLICIES[policy] };
}
