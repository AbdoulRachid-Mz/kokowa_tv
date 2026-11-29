// lib/realtime/paths.ts
// Tous les chemins Firebase Realtime Database utilisés par le serveur ET l'app.
// Aucun autre fichier n'écrit un chemin RTDB en dur : on passe par ces fonctions.
// La liste est reprise dans docs/API_MOBILE.md (section « Temps réel ») pour l'app Flutter.
//
// Règles :
// - seul le serveur écrit (Admin SDK), après le COMMIT PostgreSQL ;
// - l'app lit seulement (règles RTDB : lecture publique de editions et live) ;
// - chaque objet écrit porte updatedAt (millisecondes) pour repérer un état figé.

/** Version du format des objets écrits dans RTDB (à incrémenter si un champ change de sens). */
export const RTDB_SCHEMA_VERSION = 1;

export const rtdbPaths = {
  /** Racine d'une édition : liveMatch, liveUrl, liveStream, subGroups, updatedAt. */
  edition: (editionId: number) => `editions/${editionId}`,
  /** Combat en cours de l'édition (pointeur { subGroupId, matchId, status… }) ou null. */
  editionLiveMatch: (editionId: number) => `editions/${editionId}/liveMatch`,
  /** Lien du direct vidéo de l'édition (YouTube / Facebook Live) ou absent. */
  editionLiveUrl: (editionId: number) => `editions/${editionId}/liveUrl`,
  /** Détail du direct vidéo : { url, title, startedAt, isLive }. */
  editionLiveStream: (editionId: number) => `editions/${editionId}/liveStream`,
  /** Tous les sous-groupes d'une édition. */
  subGroups: (editionId: number) => `editions/${editionId}/subGroups`,
  /** Un sous-groupe : en-tête, scores, matches. */
  subGroup: (editionId: number, subGroupId: number) => `editions/${editionId}/subGroups/${subGroupId}`,
  /** Combats d'un sous-groupe affichés en temps réel. */
  subGroupMatches: (editionId: number, subGroupId: number) =>
    `editions/${editionId}/subGroups/${subGroupId}/matches`,
  /** Un combat : statut, chrono, cartons, résultat. */
  match: (editionId: number, subGroupId: number, matchId: number) =>
    `editions/${editionId}/subGroups/${subGroupId}/matches/${matchId}`,
  /** Directs vidéo en cours, toutes éditions : l'app affiche le bouton « DIRECT ». */
  liveStreams: () => "live",
  liveStream: (editionId: number) => `live/${editionId}`,
} as const;

/** Statuts pendant lesquels un combat est « en cours » dans l'app. */
export const ACTIVE_MATCH_STATUSES = ["live", "round_break", "reclamation"] as const;
