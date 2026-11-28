// POST /api/mobile/messages/[messageId]/report — signaler un commentaire depuis l'app.
// Réservé aux utilisateurs authentifiés Firebase (y compris le compte invité).
// Un même utilisateur ne compte qu'une fois par commentaire.
import { NextRequest, NextResponse } from "next/server";
import { verifyFirebaseToken } from "@/lib/server/auth-middleware";
import { queryOne } from "@/lib/db/neon-client";
import { REPORT_REASONS, reportsCollection, type ReportReason } from "@/lib/server/message-reports";

export async function POST(request: NextRequest, { params }: { params: Promise<{ messageId: string }> }) {
  const auth = await verifyFirebaseToken(request);
  if (!auth.user) {
    return NextResponse.json({ success: false, error: { code: 401, message: "Connexion requise" } }, { status: 401 });
  }

  const { messageId } = await params;
  const id = Number(messageId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: { code: 400, message: "Commentaire invalide" } }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const reason: ReportReason = REPORT_REASONS.includes(body?.reason) ? body.reason : "autre";
  const details = typeof body?.details === "string" ? body.details.trim().slice(0, 300) : "";

  const message = await queryOne<{ id: number; content: string; author_id: number; entity_type: string; entity_id: number }>(
    "SELECT id, content, author_id, entity_type, entity_id FROM messages WHERE id = $1 AND is_deleted = false",
    [id],
  ).catch(() => null);
  if (!message) {
    return NextResponse.json({ success: false, error: { code: 404, message: "Commentaire introuvable" } }, { status: 404 });
  }

  await reportsCollection()
    .doc(`${id}_${auth.user.uid}`)
    .set({
      messageId: id,
      messageContent: String(message.content ?? "").slice(0, 1000),
      authorId: message.author_id ?? null,
      entityType: message.entity_type ?? null,
      entityId: message.entity_id ?? null,
      reporterUid: auth.user.uid,
      reason,
      details,
      status: "pending",
      createdAt: new Date().toISOString(),
    });

  return NextResponse.json({ success: true, data: { message: "Merci, le commentaire a été signalé à l'équipe." } });
}
