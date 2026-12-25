import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/server/action-guard";
import { uploadImage } from "@/lib/server/image-upload";
import { webRoute } from "@/lib/server/web-route";

export const maxDuration = 40;

/** Envoi d'une image par l'équipe : { file, folder } → { success, url }. */
export const POST = webRoute("L'image n'a pas pu être envoyée.", async (request) => {
  await requireStaff();
  const form = await request.formData();
  return NextResponse.json({ success: true, url: await uploadImage(form.get("file"), form.get("folder")) });
});
