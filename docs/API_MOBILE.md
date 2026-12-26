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

L'API n'envoie que ce qui est actif (`is_active = TRUE`) : lutteurs, éditions, compétitions et palmarès. Un identifiant inactif répond `404`.

| Route | Contenu | Auth |
| --- | --- | --- |
| `GET /editions/latest` | Édition en cours, avec `liveMatch` et `liveUrl` | — |
| `GET /editions/{editionId}` | Détail d'une édition (phases, groupes, direct) | — |
| `GET /editions/{editionId}/standings` | Classement des régions et des lutteurs | — |
| `GET /sub-groups/{subGroupId}/matches` | En-tête du sous-groupe, combat en cours, combats | — |
| `GET /matches/{matchId}` | Détail d'un combat | — |
| `GET /fighters` | Lutteurs (`search`, `regionId`, `isChampion`, `sortOrder`, `achievementFilter`) | optionnelle |
| `GET /fighters/{fighterId}` | Fiche d'un lutteur | optionnelle |
| `GET /fighters/{fighterId}/matches` | Combats d'un lutteur (`editionId`, `allEditions`) | — |
| `GET /regions` | Régions | — |
| `GET /regions/{regionId}` | Fiche d'une région | optionnelle |
| `GET /regions/{regionId}/matches` | Combats d'une région | — |
| `GET /competitions`, `GET /competitions/{competitionId}` | Compétitions (`withEditions`) | — |
| `GET /achievements` | Palmarès de type `competition` uniquement (`editionId`, `year`, `entityType`, `position`, `limit`). `others` est toujours vide ; un autre `type` donne une liste vide | — |
| `GET /articles`, `GET /articles/{articleId}` | Articles publiés (`type`, `language`, `search`) | optionnelle |
| `GET /ads`, `GET /ads/{adId}` | Publicités actives (`position`) | — |
| `GET /transfers` | Transferts (`fighterId`, `regionId`, `status`, `search`) | — |
| `GET /team` | Équipe Kokowa TV (profils publics, sans e-mail ni téléphone) | — |
| `GET /referees`, `GET /referees/{refereeId}` | Arbitres actifs | — |
| `GET /messages` | Messages d'un contenu (`entityType`, `entityId`) | — |
| `POST /messages` | Publier `{ entityType, entityId, content, parentMessageId? }` | obligatoire |
| `GET /me/likes`, `POST /me/likes` | « J'aime » de l'utilisateur ; bascule `{ entityType, entityId }` | obligatoire |
| `POST /analytics/open` | Signaler l'ouverture de l'app `{ installId, platform, appVersion?, isLoggedIn? }` (voir « Mesure d'usage ») | — |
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

## Mesure d'usage

La page `/ad/analytics` affiche les utilisateurs actifs, à partir d'un signal envoyé par l'app : `POST /api/mobile/v1/analytics/open`.

**Quand l'envoyer :** au démarrage de l'app, puis au retour au premier plan si le dernier envoi date de plus de 30 minutes. Sans attendre la réponse et sans nouvel essai en cas d'échec.

| Champ | Valeur |
| --- | --- |
| `installId` | UUID v4 créé au premier lancement et gardé sur le téléphone. Jamais l'identifiant du compte ni celui de l'appareil. |
| `platform` | `android`, `ios` ou `other` |
| `appVersion` | Facultatif : l'en-tête `X-App-Version` est utilisé sinon |
| `isLoggedIn` | Facultatif : `true` si un compte est connecté |

```dart
// Dépendances : http, shared_preferences, uuid
class UsageTracker with WidgetsBindingObserver {
  static const _interval = Duration(minutes: 30);
  DateTime? _lastSent;

  void start() {
    WidgetsBinding.instance.addObserver(this);
    unawaited(_send());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) unawaited(_send());
  }

  Future<void> _send() async {
    final now = DateTime.now();
    if (_lastSent != null && now.difference(_lastSent!) < _interval) return;
    _lastSent = now;
    try {
      final prefs = await SharedPreferences.getInstance();
      var id = prefs.getString('install_id');
      if (id == null) {
        id = const Uuid().v4();
        await prefs.setString('install_id', id);
      }
      await http
          .post(
            Uri.parse('$apiBaseUrl/api/mobile/v1/analytics/open'),
            headers: {
              'Content-Type': 'application/json',
              'X-App-Id': 'mobile-client',
              'X-App-Version': appVersion,
            },
            body: jsonEncode({
              'installId': id,
              'platform': Platform.isAndroid ? 'android' : Platform.isIOS ? 'ios' : 'other',
              'isLoggedIn': FirebaseAuth.instance.currentUser != null,
            }),
          )
          .timeout(const Duration(seconds: 10));
    } catch (_) {
      // La mesure ne doit jamais gêner l'utilisateur
    }
  }
}
// Dans main(), après runApp : UsageTracker().start();
```

**Côté serveur :** l'app reçoit sa réponse tout de suite. Les ouvertures s'accumulent dans Redis et sont écrites en base en un seul lot, une fois par minute au plus. Sans Redis, chaque ouverture fait une petite écriture. En base, `app_daily_activity` contient une ligne par téléphone et par jour (jour au Niger) et `app_installs` la date de première ouverture. Ni compte, ni e-mail, ni adresse IP ; le pays vient de l'hébergeur.

**Limites :** réinstaller l'app crée un nouvel utilisateur, et les versions de l'app qui n'envoient pas ce signal ne sont pas comptées.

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
4. Migration `018` (utilisateurs actifs), et `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` pour Redis (facultatif : sans Redis, tout fonctionne en écrivant directement en base).
5. Régler `min_app_version` dans l'admin quand une version de l'app doit être imposée.
