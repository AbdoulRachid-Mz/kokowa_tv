// actions/realtime.ts
// Actions de l'administration sur le temps réel. L'émission des événements est
// dans lib/realtime/emit.ts, non appelable depuis le navigateur.
"use server";

import { syncMatchRealtime, syncSubGroupRealtime, getRealtimeDBStats } from "@/lib/realtime/rtdb-sync";
import { requireStaff } from "@/lib/server/action-guard";

/**
 * Récupère les statistiques du système realtime Firestore.
 * Remplace l'ancien wsManager.getStats() (qui retournait les stats WebSocket).
 */
export async function getRealtimeStats() {
  await requireStaff();
  return getRealtimeDBStats();
}

/**
 * Force la synchronisation d'un match avec Firestore.
 * Utile pour les cas de re-sync manuelle depuis l'interface admin.
 */
export async function forceSyncMatch(matchId: number): Promise<{ success: boolean; error?: string }> {
  try {
    await requireStaff();
    await syncMatchRealtime(matchId, "force_sync");
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Force la synchronisation d'un sous-groupe avec Firestore.
 */
export async function forceSyncSubGroup(subGroupId: number): Promise<{ success: boolean; error?: string }> {
  try {
    await requireStaff();
    await syncSubGroupRealtime(subGroupId, "force_sync");
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}
