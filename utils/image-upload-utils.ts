// utils/image-upload-utils.ts
import imageCompression from "browser-image-compression";
import { MAX_UPLOAD_BYTES, type UploadFolder } from "@/constants/uploads";
import { fetchJson } from "@/lib/client/fetch-json";

export function compressImage(
  file: File,
  options: { maxSizeMB: number; maxWidthOrHeight: number; onProgress?: (progress: number) => void },
): Promise<File> {
  return imageCompression(file, {
    ...options,
    // Marge sous la limite du serveur
    maxSizeMB: Math.min(options.maxSizeMB, (MAX_UPLOAD_BYTES / 1024 / 1024) * 0.95),
    useWebWorker: true,
  });
}

/** Envoie l'image au serveur, qui la vérifie puis la dépose chez l'hébergeur. */
export async function uploadImage(file: File, folder: UploadFolder): Promise<string> {
  const body = new FormData();
  body.append("file", file, file.name);
  body.append("folder", folder);
  const { url } = await fetchJson<{ url: string }>("/api/uploads", { method: "POST", body });
  return url;
}
