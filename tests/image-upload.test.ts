// Envoi d'images : réservé à l'équipe, format et taille vérifiés par le serveur.
// Cloudinary et la base sont simulés : ce test n'envoie et n'écrit rien.
import { setTestActor } from "./helpers/mock-staff-session";
import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";
import { NextRequest } from "next/server";

const sql: { text: string; params: unknown[] }[] = [];
const run = async (text: string, params: unknown[] = []) => {
  sql.push({ text, params });
  return [{ id: 3, name: "Tahoua" }];
};
mock.module("@/lib/db/neon-client", () => ({ query: run, queryOne: async (t: string, p?: unknown[]) => (await run(t, p))[0], pool: {} }));
mock.module("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));

const { POST } = await import("@/app/api/uploads/route");
const { signUpload } = await import("@/lib/server/image-upload");
const { updateRegion } = await import("@/actions/regions");

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const realFetch = globalThis.fetch;
let sent: FormData[] = [];
globalThis.fetch = (async (_url: string, init: RequestInit) => {
  sent.push(init.body as FormData);
  return Response.json({ secure_url: "https://res.cloudinary.com/x/image.png" });
}) as unknown as typeof fetch;

afterAll(() => {
  globalThis.fetch = realFetch;
});

const send = (bytes: Uint8Array, folder = "articles", type = "image/png") => {
  const body = new FormData();
  body.append("file", new File([bytes as BlobPart], "photo.png", { type }));
  body.append("folder", folder);
  return POST(new NextRequest("http://localhost/api/uploads", { method: "POST", body }));
};

describe("Envoi d'images", () => {
  beforeEach(() => {
    sent = [];
    sql.length = 0;
    setTestActor("editor");
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
  });

  it("visiteur ou simple utilisateur : refusé, rien n'est envoyé", async () => {
    setTestActor(null);
    expect([401, 403]).toContain((await send(PNG)).status);
    setTestActor("user");
    expect((await send(PNG)).status).toBe(403);
    expect(sent).toEqual([]);
  });

  it("faux PNG, dossier inconnu, fichier vide ou trop lourd : refusés", async () => {
    expect((await send(new TextEncoder().encode("<svg onload=alert(1)>"))).status).toBe(415);
    expect((await send(PNG, "../autre")).status).toBe(400);
    expect((await send(new Uint8Array())).status).toBe(400);
    const heavy = new Uint8Array(4 * 1024 * 1024 + 1);
    heavy.set(PNG);
    expect((await send(heavy)).status).toBe(413);
    expect(sent).toEqual([]);
  });

  it("avec les clés : envoi signé, sans réglage public ni secret transmis", async () => {
    process.env.CLOUDINARY_API_KEY = "cle";
    process.env.CLOUDINARY_API_SECRET = "secret-test";
    const response = await send(PNG);
    expect(await response.json()).toEqual({ success: true, url: "https://res.cloudinary.com/x/image.png" });
    const form = sent[0];
    expect(form.get("upload_preset")).toBeNull();
    const params = { folder: "articles", timestamp: String(form.get("timestamp")) };
    expect(form.get("signature")).toBe(signUpload(params, "secret-test"));
    expect([...form.values()]).not.toContain("secret-test");
  });

  it("signature conforme à l'exemple de la documentation Cloudinary", () => {
    const params = { timestamp: "1315060510", public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" };
    expect(signUpload(params, "abcd")).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("région : la modification rapide ne touche ni au drapeau ni au stade", async () => {
    const form = new FormData();
    form.append("name", "Tahoua");
    form.append("code", "TA");
    form.append("description", "");
    await updateRegion(3, form);
    const update = sql.find(({ text }) => text.startsWith("UPDATE regions"))!;
    expect(update.text).toBe("UPDATE regions SET name = $1, code = $2, description = $3 WHERE id = $4");
    expect(update.params).toEqual(["Tahoua", "TA", null, 3]);
  });
});
