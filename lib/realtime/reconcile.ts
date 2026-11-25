// lib/realtime/reconcile.ts
// Remet Firebase RTDB d'accord avec PostgreSQL (la source de vérité).
//
// Pourquoi : les écritures RTDB se font après le COMMIT, sans bloquer la réponse.
// Si l'une échoue (délai, fonction coupée), un combat peut rester « en direct »
// ou « en pause » dans l'app alors qu'il est terminé (ex. combats 58 et 460).
// Cette tâche repère ces écarts et réécrit l'état depuis la base.

import { query } from "@/lib/db/neon-client";
import { getAdminRTDB } from "./rtdb-admin";
import { ACTIVE_MATCH_STATUSES, rtdbPaths } from "./paths";
import { syncMatchRealtime } from "./rtdb-sync";

export interface ReconcileReport {
  checkedMatches: number;
  fixedMatches: Array<{ matchId: number; rtdbStatus: string; dbStatus: string | null }>;
  clearedLivePointers: number[];
}

const ACTIVE = new Set<string>(ACTIVE_MATCH_STATUSES);

export async function reconcileRealtime(): Promise<ReconcileReport> {
  const db = getAdminRTDB();
  const editions = ((await db.ref("editions").once("value")).val() ?? {}) as Record<string, any>;

  // 1. Combats affichés comme en cours dans RTDB
  const shown: Array<{ editionId: number; subGroupId: number; matchId: number; status: string }> = [];
  const pointers: Array<{ editionId: number; matchId: number }> = [];

  for (const [editionKey, edition] of Object.entries(editions)) {
    const editionId = Number(editionKey);
    if (edition?.liveMatch?.matchId) pointers.push({ editionId, matchId: Number(edition.liveMatch.matchId) });
    for (const [subGroupKey, subGroup] of Object.entries<any>(edition?.subGroups ?? {})) {
      for (const [matchKey, m] of Object.entries<any>(subGroup?.matches ?? {})) {
        if (m && ACTIVE.has(String(m.status))) {
          shown.push({ editionId, subGroupId: Number(subGroupKey), matchId: Number(matchKey), status: String(m.status) });
        }
      }
    }
  }

  const ids = [...new Set([...shown.map((s) => s.matchId), ...pointers.map((p) => p.matchId)])];
  const rows = ids.length
    ? await query<{ id: number; status: string }>(`SELECT id, status FROM matches WHERE id = ANY($1::int[])`, [ids])
    : [];
  const dbStatus = new Map(rows.map((r) => [Number(r.id), r.status]));

  // 2. Réécrire depuis la base chaque combat dont l'état diffère
  const report: ReconcileReport = { checkedMatches: shown.length, fixedMatches: [], clearedLivePointers: [] };
  for (const s of shown) {
    const actual = dbStatus.get(s.matchId) ?? null;
    if (actual === s.status) continue;
    if (actual === null) {
      await db.ref(rtdbPaths.match(s.editionId, s.subGroupId, s.matchId)).remove();
    } else {
      await syncMatchRealtime(s.matchId, "reconcile");
    }
    report.fixedMatches.push({ matchId: s.matchId, rtdbStatus: s.status, dbStatus: actual });
  }

  // 3. Le pointeur « combat en cours » d'une édition ne doit viser qu'un combat en cours
  for (const p of pointers) {
    if (!ACTIVE.has(String(dbStatus.get(p.matchId)))) {
      await db.ref(rtdbPaths.editionLiveMatch(p.editionId)).set(null);
      report.clearedLivePointers.push(p.editionId);
    }
  }

  if (report.fixedMatches.length || report.clearedLivePointers.length) {
    console.warn("Réconciliation RTDB : écarts corrigés", report);
  }
  return report;
}
