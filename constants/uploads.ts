// constants/uploads.ts
// Règles d'envoi des images, communes au navigateur et au serveur.

/** Vercel refuse un corps de requête de plus de 4,5 Mo. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export const UPLOAD_FOLDERS = [
  "images",
  "achievements/medals",
  "articles",
  "coaches/profiles",
  "competitions",
  "fighters/covers",
  "fighters/profiles",
  "media",
  "regions/flags",
  "regions/stadiums",
  "teams/covers",
  "teams/profiles",
  "videos/thumbnails",
] as const;

export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];
