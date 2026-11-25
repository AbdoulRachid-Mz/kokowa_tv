import { describe, it, expect } from "bun:test";
import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, mobileRoute, zId, zPagination, pageMeta } from "@/lib/server/mobile-route";

const req = (url: string, headers: Record<string, string> = {}) =>
  new NextRequest(`http://localhost:3000${url}`, {
    headers: { "x-app-id": "mobile-client", ...headers },
  });

const ctx = (params: Record<string, string> = {}) => ({ params: Promise.resolve(params) });

describe("mobileRoute — contrat de l'API mobile v1", () => {
  const route = mobileRoute(
    async ({ params, query }) => {
      if (params.matchId === 404) throw ApiError.notFound("MATCH_NOT_FOUND", "Combat introuvable");
      if (params.matchId === 500) throw new Error("connexion SQL perdue");
      return { data: { id: params.matchId, page: query.page }, meta: pageMeta(query.page, query.limit, 45) };
    },
    { params: z.object({ matchId: zId }), query: zPagination, cache: "static" },
  );

  it("renvoie { data, meta } en succès, avec cache et ETag", async () => {
    const res = await route(req("/api/mobile/v1/matches/7?page=2"), ctx({ matchId: "7" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: { id: 7, page: 2 },
      meta: { page: 2, limit: 20, total: 45, hasMore: true },
    });
    expect(res.headers.get("cache-control")).toContain("s-maxage=300");
    expect(res.headers.get("etag")).toBeTruthy();
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("répond 304 quand l'ETag n'a pas changé", async () => {
    const first = await route(req("/api/mobile/v1/matches/7"), ctx({ matchId: "7" }));
    const etag = first.headers.get("etag")!;
    const second = await route(req("/api/mobile/v1/matches/7", { "if-none-match": etag }), ctx({ matchId: "7" }));
    expect(second.status).toBe(304);
  });

  it("transforme une ApiError en { error: { code, message, requestId } }", async () => {
    const res = await route(req("/api/mobile/v1/matches/404"), ctx({ matchId: "404" }));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("MATCH_NOT_FOUND");
    expect(body.error.message).toBe("Combat introuvable");
    expect(typeof body.error.requestId).toBe("string");
  });

  it("refuse un paramètre invalide avec VALIDATION_ERROR (400)", async () => {
    const res = await route(req("/api/mobile/v1/matches/abc?limit=500"), ctx({ matchId: "abc" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.length).toBeGreaterThan(0);
  });

  it("masque le détail d'une erreur inattendue (INTERNAL, 500)", async () => {
    const res = await route(req("/api/mobile/v1/matches/500"), ctx({ matchId: "500" }));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe("INTERNAL");
    expect(body.error.message).not.toContain("SQL");
  });

  it("exige X-App-Id et répond au format v1", async () => {
    const res = await route(new NextRequest("http://localhost:3000/api/mobile/v1/matches/7"), ctx({ matchId: "7" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("BAD_REQUEST");
    expect(body.success).toBeUndefined();
  });
});
