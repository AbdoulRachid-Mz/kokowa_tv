import { describe, it, expect } from "bun:test";
import { NextRequest } from "next/server";
import { apiHandler } from "@/lib/server/api-handler";

describe("API Handler X-App-Id & Performance - Kokowa TV", () => {
  it("rejette les requêtes avec App ID invalide quand skipAppIdValidation est false", async () => {
    const req = new NextRequest("http://localhost:3000/api/test/mobile", {
      headers: {
        "x-app-id": "hacker-app",
      },
    });

    const res = await apiHandler(
      req,
      {},
      async () => Response.json({ ok: true }),
      { skipAppIdValidation: false }
    );

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.message).toContain("Application non autorisée");
  });

  it("accepte les requêtes avec App ID 'mobile-client'", async () => {
    const req = new NextRequest("http://localhost:3000/api/test/mobile", {
      headers: {
        "x-app-id": "mobile-client",
      },
    });

    const res = await apiHandler(
      req,
      {},
      async (r, ctx) => Response.json({ ok: true, appId: ctx.appId }),
      { skipAppIdValidation: false }
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.appId).toBe("mobile-client");
  });

  it("exécute le handler léger en moins de 50ms en mémoire", async () => {
    const req = new NextRequest("http://localhost:3000/api/test/public", {
      headers: { "x-app-id": "web-client" },
    });

    const start = performance.now();
    const res = await apiHandler(
      req,
      {},
      async () => Response.json({ success: true, timestamp: Date.now() }),
      { skipAppIdValidation: false }
    );
    const duration = performance.now() - start;

    expect(res.status).toBe(200);
    // En local, un handler sans I/O doit répondre en < 50ms
    expect(duration).toBeLessThan(50);
  });
});
