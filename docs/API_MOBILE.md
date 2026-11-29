# API mobile Kokowa TV — v1

L'app Flutter lit l'état par l'API REST `/api/mobile/v1`, puis reçoit les changements en direct par Firebase Realtime Database et les alertes par FCM. La description complète des routes est générée depuis le code : `GET /api/mobile/v1/openapi.json`.

## Architecture

```text
app/api/mobile/v1/<ressource>/route.ts   route fine : validation Zod -> service -> réponse
lib/server/mobile-route.ts               mobileRoute() : X-App-Id, CORS, limite, cache, ETag, erreurs
lib/services/mobile.ts                   une fonction par ressource (ce que l'app reçoit)
lib/contracts/mobile.ts                  contrat Zod de chaque ressource (+ types TypeScript)
lib/mobile/legacy.ts                     adaptateur des requêtes historiques (actions/mobile)
lib/realtime/paths.ts                    tous les chemins Firebase RTDB
lib/push.ts                              sujets FCM et format des données de notification
```

Les requêtes SQL restent dans `actions/mobile/*` : elles servent aussi le site public. La v1 fixe le format de sortie, quelle que soit la forme qu'elles renvoient.

## Règles du contrat

| Sujet | Règle |
| --- | --- |
| Version | Préfixe `/api/mobile/v1`. Dans une version, un champ peut être **ajouté**, jamais renommé ni retiré. Un changement cassant ouvre `/v2`. |
| En-têtes envoyés par l'app | `X-App-Id: mobile-client` (obligatoire), `X-App-Version: 1.4.0`, `Authorization: Bearer <ID token Firebase>` si connecté |
| Succès | `{ "data": …, "meta": { … } }` (`meta` seulement si utile) |
| Erreur | `{ "error": { "code": "MATCH_NOT_FOUND", "message": "…", "requestId": "…", "details"?: … } }` avec le bon statut HTTP |
| Nommage | Clés en camelCase, identifiants numériques, compteurs en nombre, dates en ISO 8601 |
| Listes | `?page=1&limit=20` (limite max 50) ; `meta = { page, limit, total, hasMore, … }` |
| Cache | `static` (5 min) : régions, compétitions, palmarès, articles, pubs, équipe · `standard` (1 min) : éditions, lutteurs, listes · `live` (`no-store`) : tout ce qui contient un combat en cours · réponses personnalisées : `private, no-store` |
| ETag | Chaque réponse a un `ETag`. L'app renvoie `If-None-Match` ; si rien n'a changé : `304` sans corps. |
| Authentification | Lecture publique. Routes « optional » : contenu personnalisé si un jeton est envoyé. Publier un message ou un « j'aime » exige le jeton : l'utilisateur est **toujours** celui du jeton. |
| Version minimale | `GET /v1/settings` renvoie `minAppVersion` (réglage `min_app_version`). En dessous, l'app affiche « Mise à jour nécessaire ». |

### Codes d'erreur

| Code | Statut | Quand |
| --- | --- | --- |
| `BAD_REQUEST` | 400 | En-tête ou corps manquant |
| `VALIDATION_ERROR` | 400 | Paramètre invalide (`details` liste les champs) |
| `UNAUTHORIZED` | 401 | Jeton absent ou invalide sur une route qui l'exige |
| `FORBIDDEN` | 403 | Droits insuffisants |
| `NOT_FOUND`, `MATCH_NOT_FOUND`, `EDITION_NOT_FOUND`, `FIGHTER_NOT_FOUND`, `REGION_NOT_FOUND`, `COMPETITION_NOT_FOUND`, `SUB_GROUP_NOT_FOUND`, `ARTICLE_NOT_FOUND` | 404 | Ressource introuvable |
| `RATE_LIMITED` | 429 | Trop de requêtes |
| `INTERNAL` | 500 | Erreur serveur (détail dans les journaux, retrouvable par `requestId`) |

## Routes

| Route | Contenu | Auth |
| --- | --- | --- |
| `GET /editions/latest` | Édition en cours, avec `liveMatch` et `liveUrl` | — |
| `GET /editions/{editionId}` | Détail d'une édition (phases, groupes, direct) | — |
| `GET /editions/{editionId}/standings` | Classement des régions et des lutteurs | — |
| `GET /sub-groups/{subGroupId}/matches` | En-tête du sous-groupe, combat en cours, combats | — |
| `GET /matches/{matchId}` | Détail d'un combat | — |
| `GET /fighters` | Lutteurs (`search`, `regionId`, `isChampion`, `isActive`, `sortOrder`, `achievementFilter`) | optionnelle |
| `GET /fighters/{fighterId}` | Fiche d'un lutteur | optionnelle |
| `GET /fighters/{fighterId}/matches` | Combats d'un lutteur (`editionId`, `allEditions`) | — |
| `GET /regions` | Régions | — |
| `GET /regions/{regionId}` | Fiche d'une région | optionnelle |
| `GET /regions/{regionId}/matches` | Combats d'une région | — |
| `GET /competitions`, `GET /competitions/{competitionId}` | Compétitions (`withEditions`) | — |
| `GET /achievements` | Palmarès (`editionId`, `year`, `entityType`, `type`, `position`, `limit`) | — |
| `GET /articles`, `GET /articles/{articleId}` | Articles publiés (`type`, `language`, `search`) | optionnelle |
| `GET /ads`, `GET /ads/{adId}` | Publicités actives (`position`) | — |
| `GET /transfers` | Transferts (`fighterId`, `regionId`, `status`, `search`) | — |
| `GET /team` | Équipe Kokowa TV (profils publics, sans e-mail ni téléphone) | — |
| `GET /referees`, `GET /referees/{refereeId}` | Arbitres actifs | — |
| `GET /messages` | Messages d'un contenu (`entityType`, `entityId`) | — |
| `POST /messages` | Publier `{ entityType, entityId, content, parentMessageId? }` | obligatoire |
| `GET /me/likes`, `POST /me/likes` | « J'aime » de l'utilisateur ; bascule `{ entityType, entityId }` | obligatoire |
| `GET /settings` | Réglages publics : `minAppVersion`, `latestAppVersion`, `isUnderMaintenance`, `isUpdateRequired` | — |

L'ancienne API `/api/mobile/*` reste en service, inchangée, pour les versions de l'app déjà installées. Elle sera retirée quand plus aucune app ne l'appelle (à suivre dans les journaux `[api-perf]` par chemin).

## Temps réel (Firebase RTDB)

L'API donne l'état de départ ; Firebase pousse les changements. Seul le serveur écrit, après l'enregistrement en base (règles : `database.rules.json`).

| Chemin | Contenu |
| --- | --- |
| `editions/{editionId}/liveMatch` | Combat en cours de l'édition (`{ subGroupId, matchId, status, fighter1Id, fighter2Id, startTime }`) ou `null` |
| `editions/{editionId}/liveUrl` | Lien du direct vidéo de l'édition |
| `editions/{editionId}/liveStream` | `{ url, title, startedAt, isLive }` |
| `editions/{editionId}/subGroups/{subGroupId}` | En-tête et scores du sous-groupe |
| `editions/{editionId}/subGroups/{subGroupId}/matches/{matchId}` | Statut, chrono, cartons, résultat d'un combat |
| `live/{editionId}` | Direct vidéo en cours (bouton « DIRECT » de l'app) |

Chaque combat et sous-groupe porte `updatedAt` (ms) et `schemaVersion`. Si un écrit échoue, l'état peut rester figé : la tâche `/api/cron/realtime-reconcile` (chaque nuit, `CRON_SECRET` requis) et le bouton « Réparer le temps réel » (`/ad/realtime`) le remettent d'accord avec la base.

## Notifications (FCM)

| Sujet | Envoyé pour |
| --- | --- |
| `live` | Début de combat, direct vidéo |
| `results` | Fin de combat |
| `news`, `transfers` | Actualités, transferts |
| `global` | Anciennes versions de l'app (sans `prefs_v2`) |

Données jointes à chaque notification : `{ type, id, route, category }`, par exemple `{ "type": "match", "id": "457", "route": "match/457", "category": "live" }`. Pour un direct vidéo, `url` contient le lien à ouvrir. Canal Android : `high_importance_channel`.

## À déployer

1. Variables Vercel : `CRON_SECRET` (chaîne aléatoire) pour la tâche de réconciliation.
2. Migrations `012`, `013` et `014` (`bun run migrate:up`).
3. Règles RTDB : `firebase deploy --only database` avec `database.rules.json`.
4. Régler `min_app_version` dans l'admin quand une version de l'app doit être imposée.
