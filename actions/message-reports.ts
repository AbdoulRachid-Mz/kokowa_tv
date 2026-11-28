// @/actions/message-reports.ts — modération des commentaires signalés (admin).
"use server";

import { requireStaff } from "@/lib/server/action-guard";
import { query } from "@/lib/db/neon-client";
import { revalidatePath } from "next/cache";
import { reportsCollection, type MessageReport } from "@/lib/server/message-reports";

/** Signalements en attente, regroupés par commentaire (le plus signalé en premier). */
export async function getPendingMessageReports(): Promise<
  { messageId: number; messageContent: string; entityType: string | null; entityId: number | null; count: number; reasons: string[]; lastAt: string }[]
> {
  await requireStaff();
  const snap = await reportsCollection().where("status", "==", "pending").limit(500).get();
  const byMessage = new Map<number, { messageId: number; messageContent: string; entityType: string | null; entityId: number | null; count: number; reasons: Set<string>; lastAt: string }>();
  for (const doc of snap.docs) {
    const r = doc.data() as MessageReport;
    const g = byMessage.get(r.messageId) ?? {
      messageId: r.messageId,
      messageContent: r.messageContent,
      entityType: r.entityType,
      entityId: r.entityId,
      count: 0,
      reasons: new Set<string>(),
      lastAt: r.createdAt,
    };
    g.count += 1;
    g.reasons.add(r.reason);
    if (r.createdAt > g.lastAt) g.lastAt = r.createdAt;
    byMessage.set(r.messageId, g);
  }
  return [...byMessage.values()]
    .map((g) => ({ ...g, reasons: [...g.reasons] }))
    .sort((a, b) => b.count - a.count || b.lastAt.localeCompare(a.lastAt));
}

/** Supprime le commentaire signalé (ou ignore les signalements) et clôt ses signalements. */
export async function resolveMessageReports(messageId: number, action: "delete" | "dismiss") {
  await requireStaff();
  if (!Number.isInteger(messageId) || messageId <= 0) throw new Error("Commentaire invalide");

  if (action === "delete") {
    // Masqué partout (l'API ne renvoie que is_deleted = false)
    await query("UPDATE messages SET is_deleted = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1", [messageId]);
  }
  const snap = await reportsCollection().where("messageId", "==", messageId).get();
  const batch = reportsCollection().firestore.batch();
  const status = action === "delete" ? "deleted" : "dismissed";
  snap.docs.forEach((d) => batch.update(d.ref, { status, resolvedAt: new Date().toISOString() }));
  await batch.commit();

  revalidatePath("/ad/messages/reports");
  return { success: true };
}
