// Enveloppe des routes web : un seul format d'erreur, bons statuts, aucun détail technique.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ActionAuthError } from "@/lib/server/action-guard";
import { webRoute } from "@/lib/server/web-route";

const request = (init: { cookie?: string; path?: string; ip?: string; method?: string } = {}) =>
  new NextRequest(`http://localhost${init.path ?? "/api/x"}`, {
    method: init.method ?? "GET",
    headers: { "x-forwarded-for": init.ip ?? "10.0.0.1", ...(init.cookie ? { cookie: init.cookie } : {}) },
  });

const failWith = async (error: unknown) => {
  const response = await webRoute("Message de secours.", async () => {
    throw error;
  })(request());
  return [response.status, await response.json()] as const;
};

describe("webRoute", () => {
  const log = console.error;
  beforeAll(() => { console.error = () => {}; });
  afterAll(() => { console.error = log; });

  it("donne à chaque erreur son statut et son code", async () => {
    const cases: [unknown, number, string][] = [
      [new ActionAuthError("Connexion requise.", 401), 401, "UNAUTHORIZED"],
      [new ActionAuthError("Session expirée : reconnectez-vous.", 401), 401, "UNAUTHORIZED"],
      [new ActionAuthError("Accès refusé"), 403, "FORBIDDEN"],
      [new Error("Lutteur non trouvé"), 404, "NOT_FOUND"],
      [new Error("Cette ceinture existe déjà"), 409, "CONFLICT"],
      [new Error("Filtre invalide : year"), 400, "BAD_REQUEST"],
    ];
    for (const [error, status, code] of cases) {
      expect(await failWith(error)).toEqual([status, { success: false, error: (error as Error).message, code }]);
    }
  });

  it("cache les messages techniques", async () => {
    for (const error of [
      new TypeError("Cannot read properties of undefined"),
      new Error("Erreur lors de l’exécution de la requête PostgreSQL"),
      "texte",
    ]) {
      expect(await failWith(error)).toEqual([
        500,
        { success: false, error: "Message de secours.", code: "INTERNAL" },
      ]);
    }
  });

  it("nomme les champs invalides", async () => {
    const { error } = z.object({ year: z.number({ message: "Année requise" }) }).safeParse({});
    const [status, body] = await failWith(error);
    expect(status).toBe(400);
    expect(body.details).toEqual([{ field: "year", message: "Année requise" }]);
  });

  it("complète une erreur renvoyée par le handler", async () => {
    const response = await webRoute("Secours", async () => NextResponse.json({ error: "ID invalide" }, { status: 400 }))(request());
    expect(await response.json()).toEqual({ success: false, error: "ID invalide", code: "BAD_REQUEST" });
  });

  it("partage la lecture entre visiteurs, jamais avec une session", async () => {
    let calls = 0;
    const GET = webRoute("Secours", async () => NextResponse.json({ data: ++calls }), { shared: true });
    const read = async (cookie?: string) => (await (await GET(request({ path: "/api/partage", cookie }))).json()).data;
    expect([await read(), await read()]).toEqual([1, 1]);
    expect(await read("firebase_session=abc")).toBe(2);
    expect(await read("token=abc")).toBe(3);
  });

  it("bloque un envoi en rafale depuis la même adresse", async () => {
    const POST = webRoute("Secours", async () => NextResponse.json({ ok: true }));
    let last = 200;
    for (let i = 0; i < 301; i++) last = (await POST(request({ method: "POST", ip: "10.9.9.9" }))).status;
    expect(last).toBe(429);
  });
});
