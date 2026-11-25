"use server";
// Lancement manuel de la réconciliation Firebase <-> base depuis l'admin
// (ex. un combat reste affiché « en direct » dans l'app alors qu'il est terminé).
import { requireAdmin } from "@/lib/server/action-guard";
import { reconcileRealtime, type ReconcileReport } from "@/lib/realtime/reconcile";

export async function reconcileRealtimeNow(): Promise<ReconcileReport> {
  await requireAdmin(); // accès contrôlé côté serveur
  return reconcileRealtime();
}
