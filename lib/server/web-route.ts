// lib/server/web-route.ts
//
// Enveloppe commune des routes /api du site et de l'administration. L'app mobile
// n'est pas concernée : elle passe par /api/mobile et api-handler.ts.
//
//   Liste    : { data: [...], pagination: {...} }
//   Erreur   : { success: false, error: "message en français", code: "NOT_FOUND" }
//
// Un handler lève simplement une erreur : le statut, le message et le journal
// sont décidés ici, une seule fois.
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { checkRateLimit, errorCodeForStatus } from "./api-handler";
import { createCoalescer } from "./coalesce";

interface WebRouteOptions {
  /**
   * Lecture publique identique pour tous les visiteurs : les demandes sans
   * session partagent la même réponse pendant 5 s. L'équipe lit toujours la base.
   */
  shared?: boolean;
}

/** Par adresse IP et par minute ; plusieurs téléphones peuvent partager une même adresse. */
const WRITE_LIMIT = { windowMs: 60_000, max: 300 };

interface Snapshot {
  body: string;
  status: number;
  contentType: string;
}

const sharedReads = createCoalescer<Snapshot>(5_000, (snapshot) => snapshot.status === 200);

/** Erreurs du langage ou de la base : leur texte n'aide pas l'utilisateur. */
function isTechnical(error: Error): boolean {
  return (
    ["TypeError", "ReferenceError", "RangeError", "SyntaxError"].includes(error.name) ||
    /PostgreSQL|ECONN|ETIMEDOUT|timeout|fetch failed/.test(error.message)
  );
}

function statusOf(error: unknown): number {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === "number" && status >= 400 && status < 600) return status;
  if (error instanceof SyntaxError) return 400; // corps JSON illisible
  if (!(error instanceof Error) || isTechnical(error)) return 500;
  if (/non trouvé|introuvable|not found/i.test(error.message)) return 404;
  if (/existe déjà|déjà (pris|utilisé)|utilisée?s? (par|dans)/i.test(error.message)) return 409;
  if (/invalides?\b|non supportée?|\brequise?s?\b/i.test(error.message)) return 400;
  return 500;
}

/** Réponse d'erreur uniforme ; `fallback` remplace un message technique. */
export function errorResponse(error: unknown, fallback: string): NextResponse {
  if (error instanceof ZodError) {
    const details = error.issues.map(({ path, message }) => ({ field: path.join("."), message }));
    return NextResponse.json(
      { success: false, error: "Données invalides", code: errorCodeForStatus(400), details },
      { status: 400 },
    );
  }
  const status = statusOf(error);
  const message = error instanceof Error && !isTechnical(error) && error.message ? error.message : fallback;
  return NextResponse.json({ success: false, error: message, code: errorCodeForStatus(status) }, { status });
}

/** Complète une erreur renvoyée par le handler ({ error: "…" }) avec `success` et `code`. */
async function completeError(response: Response, fallback: string): Promise<Response> {
  const body = await response.json().catch(() => null);
  const details = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const error = typeof details.error === "string" ? details.error : fallback;
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return NextResponse.json(
    { ...details, success: false, error, code: errorCodeForStatus(response.status) },
    { status: response.status, headers },
  );
}

const isAnonymous = (request: NextRequest) =>
  !request.cookies.has("firebase_session") && !request.cookies.has("token") && !request.headers.has("authorization");

export function webRoute<Args extends unknown[]>(
  fallback: string,
  handler: (request: NextRequest, ...args: Args) => Promise<Response>,
  { shared = false }: WebRouteOptions = {},
): (request: NextRequest, ...args: Args) => Promise<Response> {
  return async (request, ...args) => {
    const isRead = request.method === "GET";
    const limit = await checkRateLimit(request, isRead ? undefined : WRITE_LIMIT);
    if (!limit.success) {
      return NextResponse.json(
        { success: false, error: "Trop de requêtes. Patientez une minute.", code: "RATE_LIMITED" },
        { status: 429, headers: limit.headers },
      );
    }

    const run = async (): Promise<Response> => {
      try {
        const response = await handler(request, ...args);
        return response.status >= 400 ? await completeError(response, fallback) : response;
      } catch (error) {
        const failure = errorResponse(error, fallback);
        if (failure.status >= 500) console.error(`${request.method} ${request.nextUrl.pathname} :`, error);
        return failure;
      }
    };

    if (!shared || !isRead || !isAnonymous(request)) {
      const response = await run();
      if (!response.headers.has("cache-control")) response.headers.set("cache-control", "private, no-store");
      return response;
    }

    const snapshot = await sharedReads.get(request.nextUrl.pathname + request.nextUrl.search, async () => {
      const response = await run();
      return {
        body: await response.text(),
        status: response.status,
        contentType: response.headers.get("content-type") ?? "application/json",
      };
    });
    return new Response(snapshot.body, {
      status: snapshot.status,
      headers: { "content-type": snapshot.contentType, "cache-control": "private, no-store" },
    });
  };
}
