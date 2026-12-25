// lib/server/image-upload.ts
//
// Envoi des images vers Cloudinary depuis le serveur : le navigateur ne connaît
// ni la clé, ni le réglage d'envoi. Seule l'équipe passe par ici (app/api/uploads).
import { createHash } from "node:crypto";
import { MAX_UPLOAD_BYTES, UPLOAD_FOLDERS } from "@/constants/uploads";

class UploadError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Format réel d'après les premiers octets : l'extension et le type annoncé peuvent mentir. */
export function detectImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 8) === "PNG\r\n\x1a\n") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Signature Cloudinary : paramètres triés, puis le secret, en SHA-1. */
export function signUpload(params: Record<string, string>, secret: string): string {
  const payload = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join("&");
  return createHash("sha1").update(payload + secret).digest("hex");
}

function uploadFields(folder: string): Record<string, string> {
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (apiKey && secret) {
    const params = { folder, timestamp: String(Math.floor(Date.now() / 1000)) };
    return { ...params, api_key: apiKey, signature: signUpload(params, secret) };
  }
  // Tant que les clés ne sont pas renseignées : ancien réglage public, mais appelé
  // par le serveur. À désactiver dans Cloudinary dès que les clés sont en place.
  return { folder, upload_preset: process.env.CLOUDINARY_UPLOAD_PRESET || "games_trafics" };
}

export async function uploadImage(file: unknown, folder: unknown): Promise<string> {
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Aucune image reçue.", 400);
  if (typeof folder !== "string" || !(UPLOAD_FOLDERS as readonly string[]).includes(folder)) {
    throw new UploadError("Dossier de destination invalide.", 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Image trop lourde : 4 Mo au maximum.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) throw new UploadError("Format refusé : choisissez une image PNG, JPG ou WEBP.", 415);

  const form = new FormData();
  form.append("file", new Blob([bytes], { type }), `image.${type.slice(6)}`);
  for (const [key, value] of Object.entries(uploadFields(folder))) form.append(key, value);

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "duathyzaj";
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(30_000),
  }).catch(() => null);
  const result = await response?.json().catch(() => null);
  if (!response?.ok || typeof result?.secure_url !== "string") {
    console.error("Cloudinary a refusé l'image :", response?.status, result?.error?.message);
    throw new UploadError("L'hébergeur d'images ne répond pas. Réessayez dans un instant.", 502);
  }
  return result.secure_url;
}
