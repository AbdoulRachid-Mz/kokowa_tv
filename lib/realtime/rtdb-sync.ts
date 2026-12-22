// lib/realtime/rtdb-sync.ts
import { getAdminRTDB } from "./rtdb-admin";
import { buildRealtimeMatchPayload } from "./builders/match-builder";
import { buildRealtimeSubGroupPayload } from "./builders/subgroup-builder";
import { REALTIME_NODES, RealtimeLiveMatchInfo } from "@/types/realtime";
import { rtdbPaths, RTDB_SCHEMA_VERSION } from "./paths";

/**
 * Met à jour un match dans RTDB.
 * Chemin : editions/{editionId}/subGroups/{subGroupId}/matches/{matchId}
 */
function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timeout after ${ms}ms`)), ms),
    ),
  ]);
}

export async function syncMatchRealtime(
  matchId: number,
  event?: string
): Promise<void> {
  try {
    const { payload, editionId, subGroupId } = await withTimeout(
      buildRealtimeMatchPayload(matchId),
      8000,
      "buildRealtimeMatchPayload",
    );

    // start_time est une date fixe définie au démarrage : ne jamais l'écraser
    // une fois qu'elle est enregistrée dans RTDB.
    try {
      const db = getAdminRTDB();
      const existingRef = db.ref(
        `${REALTIME_NODES.EDITIONS}/${editionId}/subGroups/${subGroupId}/matches/${matchId}`,
      );
      const snap = await withTimeout(existingRef.once("value"), 5000, "rtdb read existing");
      const existing = snap.val() as any;
      if (existing?.startTime) {
        payload.startTime = existing.startTime;
      }
      // end_time : toujours mettre à jour (y compris null tant que le combat n'est pas terminé)
      // (déjà dans payload.endTime)
    } catch (e) {
      // conserver la valeur calculée
    }
    
    // 🔥 On met à jour dans RTDB si le match est actif ou vient de se terminer
    if (payload.status === "scheduled") {
      try {
        const db = getAdminRTDB();
        const ref = db.ref(rtdbPaths.match(editionId, subGroupId, matchId));
        await withTimeout(ref.remove(), 8000, "rtdb ref.remove");
        console.log(`RTDB: match ${matchId} retire du temps reel (status scheduled)`);
      } catch (err) {
        console.error("RTDB remove error:", err);
      }
      return;
    }

    const db = getAdminRTDB();
    const ref = db.ref(rtdbPaths.match(editionId, subGroupId, matchId));
    
    await withTimeout(
      ref.update({ ...payload, updatedAt: Date.now(), schemaVersion: RTDB_SCHEMA_VERSION }),
      8000,
      "rtdb ref.update",
    );

    console.log(`✅ RTDB sync: match ${matchId} (edition ${editionId}, subGroup ${subGroupId}) | event: ${event ?? "none"} | live: ${payload.isLive}`);
  } catch (error) {
    console.error(`❌ RTDB sync failed for match ${matchId}:`, error);
  }
}

/**
 * Supprime tous les matches d'un sous-groupe de RTDB
 */
export async function deleteRealtimeSubGroupMatches(
  subGroupId: number,
  editionId: number
): Promise<void> {
  try {
    const db = getAdminRTDB();
    const ref = db.ref(rtdbPaths.subGroupMatches(editionId, subGroupId));
    await ref.remove();
    console.log(`🗑️ RTDB: matches du subGroup ${subGroupId} supprimés (edition ${editionId})`);
  } catch (error) {
    console.error(`❌ RTDB deleteRealtimeSubGroupMatches failed for subGroup ${subGroupId}:`, error);
  }
}

/**
 * Met à jour un sous-groupe dans RTDB.
 * Chemin : editions/{editionId}/subGroups/{subGroupId}
 */
export async function syncSubGroupRealtime(
  subGroupId: number,
  event?: string
): Promise<void> {
  try {
    const { payload, editionId } = await withTimeout(
      buildRealtimeSubGroupPayload(subGroupId),
      8000,
      "buildRealtimeSubGroupPayload",
    );
    
    const db = getAdminRTDB();
    const ref = db.ref(rtdbPaths.subGroup(editionId, subGroupId));
    
    await withTimeout(
      ref.update({ ...payload, updatedAt: Date.now(), schemaVersion: RTDB_SCHEMA_VERSION }),
      8000,
      "rtdb ref.update",
    );

    console.log(`✅ RTDB sync: subGroup ${subGroupId} (edition ${editionId}) | event: ${event ?? "none"}`);
  } catch (error) {
    console.error(`❌ RTDB sync failed for subGroup ${subGroupId}:`, error);
  }
}

/**
 * Met à jour uniquement le statut live d'un match
 */
export async function updateMatchLiveState(
  matchId: number,
  editionId: number,
  subGroupId: number,
  isLive: boolean,
  status: string,
  event?: string
): Promise<void> {
  try {
    const db = getAdminRTDB();
    const ref = db.ref(rtdbPaths.match(editionId, subGroupId, matchId));
    
    await withTimeout(
      ref.update({
        isLive,
        status,
        updatedAt: Date.now(),
      }),
      8000,
      "rtdb updateMatchLiveState",
    );
  } catch (error) {
    console.error(`❌ RTDB updateMatchLiveState failed for match ${matchId}:`, error);
  }
}

/**
 * Met à jour le match live de l'édition
 */
export async function clearEditionLiveMatchIfMatches(
  editionId: number,
  matchId: number,
): Promise<void> {
  try {
    const db = getAdminRTDB();
    const ref = db.ref(rtdbPaths.edition(editionId));
    const snap = await withTimeout(ref.once("value"), 8000, "rtdb clearEditionLiveMatch read");
    const val = snap.val() as any;
    if (val?.liveMatch && Number(val.liveMatch.matchId) === Number(matchId)) {
      await withTimeout(ref.update({ liveMatch: null, updatedAt: Date.now() }), 8000, "rtdb clearEditionLiveMatch update");
      console.log(`RTDB: liveMatch cleared for edition ${editionId} (match ${matchId})`);
    }
  } catch (error) {
    console.error(`RTDB clearEditionLiveMatchIfMatches failed for edition ${editionId}:`, error);
  }
}

export async function syncEditionLiveMatch(
  editionId: number,
  liveMatchInfo: RealtimeLiveMatchInfo | null
): Promise<void> {
  try {
    const db = getAdminRTDB();
    const ref = db.ref(rtdbPaths.edition(editionId));
    const update: any = {
      updatedAt: Date.now()
    };
    if (liveMatchInfo === null) {
      update.liveMatch = null;
    } else {
      update.liveMatch = liveMatchInfo;
    }
    await withTimeout(ref.update(update), 8000, "rtdb syncEditionLiveMatch");
    console.log(`✅ RTDB liveMatch sync for edition ${editionId}: ${liveMatchInfo ? `combat ${liveMatchInfo.matchId}` : 'cleared'}`);
  } catch (error) {
    console.error(`❌ RTDB syncEditionLiveMatch failed for edition ${editionId}:`, error);
  }
}

/**
 * Supprime un combat de RTDB
 */
export async function deleteRealtimeMatchDocument(
  matchId: number,
  editionId: number,
  subGroupId: number
): Promise<void> {
  try {
    const db = getAdminRTDB();
    const ref = db.ref(rtdbPaths.match(editionId, subGroupId, matchId));
    await ref.remove();
    console.log(`🗑️ RTDB: combat ${matchId} supprimé (edition ${editionId}, subGroup ${subGroupId})`);
  } catch (error) {
    console.error(`❌ RTDB delete failed for combat ${matchId}:`, error);
  }
}

/**
 * Supprime un sous-groupe (y compris ses combats imbriqués)
 */
export async function deleteRealtimeSubGroupDocument(
  subGroupId: number,
  editionId: number
): Promise<void> {
  try {
    const db = getAdminRTDB();
    const ref = db.ref(rtdbPaths.subGroup(editionId, subGroupId));
    await ref.remove();
    console.log(`🗑️ RTDB: subGroup ${subGroupId} supprimé (edition ${editionId})`);
  } catch (error) {
    console.error(`❌ RTDB delete failed for subGroup ${subGroupId}:`, error);
  }
}

/** Éléments supprimés de PostgreSQL à retirer de RTDB. */
export interface RealtimePurge {
  /** Éditions supprimées entièrement. */
  editionIds: number[];
  subGroups: { subGroupId: number; editionId: number }[];
  matches: { matchId: number; subGroupId: number; editionId: number }[];
}

/**
 * Retire de RTDB des éléments supprimés, en une seule écriture atomique.
 * Le pointeur liveMatch d'une édition est aussi effacé s'il vise un combat supprimé.
 */
export async function purgeRealtime({ editionIds, subGroups, matches }: RealtimePurge): Promise<void> {
  const updates: Record<string, null> = {};
  try {
    for (const id of editionIds) {
      updates[rtdbPaths.edition(id)] = null;
      updates[rtdbPaths.liveStream(id)] = null;
    }
    // RTDB refuse une écriture visant à la fois un nœud et l'un de ses descendants.
    const purgedSubGroups = new Set(subGroups.map(({ subGroupId }) => subGroupId));
    for (const { editionId, subGroupId } of subGroups) {
      updates[rtdbPaths.subGroup(editionId, subGroupId)] = null;
    }
    for (const { editionId, subGroupId, matchId } of matches) {
      if (!purgedSubGroups.has(subGroupId)) updates[rtdbPaths.match(editionId, subGroupId, matchId)] = null;
    }

    const db = matches.length > 0 || Object.keys(updates).length > 0 ? getAdminRTDB() : null;
    if (!db) return;

    const deletedMatches = new Set(matches.map(({ matchId }) => matchId));
    await Promise.all(
      [...new Set(matches.map(({ editionId }) => editionId))].map(async (editionId) => {
        const path = rtdbPaths.editionLiveMatch(editionId);
        const snapshot = await withTimeout(db.ref(path).once("value"), 5000, "rtdb read liveMatch");
        if (deletedMatches.has(Number(snapshot.val()?.matchId))) updates[path] = null;
      }),
    );
    await withTimeout(db.ref().update(updates), 8000, "rtdb purge");
  } catch (error) {
    // La base fait foi : la réconciliation (/ad/realtime) rattrape un échec ici.
    console.error("❌ RTDB purge failed:", error);
  }
}

export async function getRealtimeDBStats(): Promise<{ firestoreConnected: boolean }> {
  return { firestoreConnected: true };
}