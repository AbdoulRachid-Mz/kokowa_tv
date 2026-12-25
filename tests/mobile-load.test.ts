// Tenue de l'API mobile quand beaucoup de téléphones appellent en même temps.
import { describe, it, expect } from "bun:test";
import { NextRequest } from "next/server";
import { publicHandler, withAuth } from "@/lib/server/api-handler";
import { cacheHeaders } from "@/lib/server/public-cache";
import { createCoalescer } from "@/lib/server/coalesce";

const call = (path: string, ip: string, method = "GET") =>
  new NextRequest(`http://localhost${path}`, {
    method,
    headers: { "x-app-id": "mobile-client", "x-forwarded-for": ip },
  });
const handler = async () => Response.json({ success: true });

async function count429(route: any, ip: string, total: number, method = "GET") {
  let refused = 0;
  for (let i = 0; i < total; i++) {
    const res = await route(call("/api/mobile/x", ip, method), {});
    if (res.status === 429) refused++;
  }
  return refused;
}

describe("Limite par adresse IP", () => {
  it("500 lectures publiques depuis l'adresse d'un opérateur : aucune refusée", async () => {
    expect(await count429(publicHandler(handler), "41.0.0.1", 500)).toBe(0);
  });

  it("un abus manifeste reste bloqué", async () => {
    expect(await count429(publicHandler(handler), "41.0.0.2", 3010)).toBe(10);
  });

  it("les envois et les routes connectées gardent la limite stricte", async () => {
    expect(await count429(publicHandler(handler), "41.0.0.3", 65, "POST")).toBe(5);
    expect(await count429(withAuth(handler), "41.0.0.4", 65)).toBe(5);
  });

  it("les lectures n'épuisent pas la limite des envois", async () => {
    await count429(publicHandler(handler), "41.0.0.5", 200);
    expect(await count429(publicHandler(handler), "41.0.0.5", 10, "POST")).toBe(0);
  });
});

describe("Cache partagé", () => {
  const header = (path: string, policy: any) => cacheHeaders(call(path, "1.1.1.1"), policy)["Cache-Control"];

  it("données publiques en cache, combat en cours jamais", () => {
    expect(header("/api/mobile/fighters?page=2", "standard")).toContain("s-maxage=60");
    expect(header("/api/mobile/matches/1", "finished")).toBe("public, s-maxage=30");
    expect(header("/api/mobile/matches/1", "live")).toBe("no-store");
    expect(header("/api/mobile/editions/32", "liveSummary")).toBe("public, s-maxage=5");
  });

  it("réponse personnelle : jamais en cache partagé", () => {
    expect(header("/api/mobile/fighters/1?authId=abc", "standard")).toBe("private, no-store");
    expect(header("/api/mobile/pubs?userId=4", "static")).toBe("private, no-store");
  });
});

describe("Lectures simultanées regroupées", () => {
  it("1000 demandes du même combat : une seule lecture", async () => {
    let loads = 0;
    const c = createCoalescer<number>(3000);
    const load = async () => {
      await new Promise((r) => setTimeout(r, 5));
      return ++loads;
    };
    const values = await Promise.all(Array.from({ length: 1000 }, () => c.get("7:live", load)));
    expect(new Set(values).size).toBe(1);
    expect(loads).toBe(1);
  });

  it("changement d'état : nouvelle lecture aussitôt", async () => {
    const c = createCoalescer<string>(3000);
    expect(await c.get("7:live", async () => "live")).toBe("live");
    expect(await c.get("7:completed", async () => "completed")).toBe("completed");
  });

  it("échec ou résultat refusé : non gardé ; durée respectée", async () => {
    const c = createCoalescer<number>(20, (v) => v > 0);
    await c.get("a", async () => { throw new Error("x"); }).catch(() => {});
    expect(await c.get("a", async () => -1)).toBe(-1);
    expect(await c.get("a", async () => 2)).toBe(2);
    expect(await c.get("a", async () => 3)).toBe(2);
    await new Promise((r) => setTimeout(r, 30));
    expect(await c.get("a", async () => 4)).toBe(4);
  });
});
