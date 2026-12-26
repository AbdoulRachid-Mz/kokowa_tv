import { describe, expect, it, mock } from "bun:test";
import { NextRequest } from "next/server";

const deleted: string[] = [];
mock.module("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => {}, delete: (name: string) => deleted.push(name) }),
  headers: async () => new Headers(),
}));

const { POST } = await import("@/app/api/auth/sign-out/route");

describe("Déconnexion", () => {
  it("supprime le cookie de session, même sans X-App-Id", async () => {
    const request = new NextRequest("http://localhost/api/auth/sign-out", { method: "POST" });
    const response = await POST(request, {} as never);
    expect(response.status).toBe(200);
    expect(deleted).toEqual(["firebase_session"]);
  });
});
