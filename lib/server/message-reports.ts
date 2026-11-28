// Signalements de commentaires (exigés par Google Play pour le contenu des utilisateurs).
// Stockés dans Firestore (collection « message_reports ») : aucune modification de la
// base SQL de production n'est nécessaire.
import admin from "@/lib/firebase-admin";

export const REPORT_REASONS = ["spam", "insulte", "inapproprie", "autre"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: "Spam ou publicité",
  insulte: "Propos injurieux ou haineux",
  inapproprie: "Contenu inapproprié",
  autre: "Autre",
};

export type MessageReport = {
  id: string;
  messageId: number;
  messageContent: string;
  authorId: number | null;
  entityType: string | null;
  entityId: number | null;
  reporterUid: string;
  reason: ReportReason;
  details: string;
  status: "pending" | "deleted" | "dismissed";
  createdAt: string;
};

export function reportsCollection() {
  return admin.firestore().collection("message_reports");
}
