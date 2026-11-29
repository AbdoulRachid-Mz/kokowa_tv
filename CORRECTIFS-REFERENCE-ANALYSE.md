# Analyse des correctifs de référence — `kokowa_tv_site_en_ligne_correctifs`

Date : 29/11/2026  
Branche de départ : `deploy` @ `a527d96` (identique à la version de référence des patches).  
Source : 13 patches + dossier `fichiers/` (état final attendu) dans `C:\Users\user\Desktop\abdoul\dev\kokowa_tv_site_en_ligne_correctifs`.

## Écarts identifiés (un par patch)

| # | Patch | Écart constaté dans le projet courant | Correctif attendu |
|---|---|---|---|
| 01 | Inscription | Pseudo non unique, e-mail déjà en base mal signalé | Suffixer le pseudo, erreur 409 claire, rangée conservée |
| 02 | app-settings mobile | `minAppVersion` / `forceUpdate` absents de la réponse | Ajouter les deux champs au contrat mobile |
| 03 | Notifications | `PUSH_DISABLED` non respecté en local, envois non tracés, réclamation non notifiée, doublons possibles, direct expiré non signalé | Journalisation, garde locale, tag par combat, alerte > 1 h |
| 04 | `AccountConflictError` | Classe exportée depuis un fichier `"use server"` (Next.js refuse) + `birthDate` décalé d'un fuseau | Déplacer la classe dans `lib/server/account-errors.ts`, `to_char` SQL |
| 05 | Compétitions | `GET /api/competitions?with_editions=true` → 500 (`ce2.status` inexistant), page détail figée sur l'id 11, stats pubs invalides | Déduire le statut des dates, accepter le slug, réécrire la requête de stats |
| 06 | Admin | Pages vidéos/arbitre plantent sur image invalide, `/create` en mode édition, palmarès charge une API inexistante | `safeImageSrc()`, garde sur l'id, `/api/archives/[id]` |
| 07 | Groupes de phase | « Voir » / « Modifier » → `/ad/sub_groups/...` (404) (normalement deja corrige par user), date brute illisible | Liens `/ad/phase-groups/...`, date `fr-FR` (`Africa/Niamey`) |
| 08 | Notifications rapides | Server Action sérialisée : 0,5–6 s de retard, réglage non mis en cache | Route `POST /api/matches/[id]/push` en parallèle, cache 30 s |
| 09 | Notifications rapides (2) | Condition FCM lente (19–67 s), reprise et cartons non notifiés | Sujet FCM + condition en parallèle, `notifyMatch` sur reprise, `after()` sur carton |
| 10 | Fin de combat | Notification générique sans vainqueur | Message « Victoire de X » avec perdant/forfait et durée |
| 11 | `/suppression-compte` | 404 (exigence Google Play) | Page publique avec étapes et politique de données |
| 12 | Signalement | Route absente pour l'app 1.0.4, modération inexistante, suppression non sécurisée | API `report`, page admin, garde auteur/équipe |
| 13 | app-settings mobile | `maintenanceMessage` dupliqué | Supprimer le doublon, garder un seul champ |

## État d'application

Les 13 patches ont été appliqués dans l'ordre, sous forme de 13 commits (`5017cba` → `417a780`), sans conflit.

| # | Statut | Vérification |
|---|---|---|
| 01 | Appliqué | Commit `5017cba` |
| 02 | Appliqué | Commit `fb8e333` ; contrat mobile testé en HTTP (200) |
| 03 | Appliqué | Commit `47f7981` ; `PUSH_DISABLED`, logs et tag vérifiés dans `lib/push.ts` |
| 04 | Appliqué | Commit `532d582` ; `AccountConflictError` hors `"use server"` |
| 05 | Appliqué | Commit `5183325` ; `GET /api/competitions?with_editions=true` testé : **200** (avant : 500) |
| 06 | Appliqué | Commit `990e3b2` ; `safeImageSrc()` et `/placeholder.svg` présents |
| 07 | Appliqué | Commit `3c370df` ; liens `/ad/phase-groups/...` et date `fr-FR` |
| 08 | Appliqué | Commit `046c48d` ; route `/api/matches/[id]/push` protégée (401 sans session) |
| 09 | Appliqué | Commit `b45cda0` ; reprise notifiée, cartons via `after()` |
| 10 | Appliqué | Commit `ed4be3b` ; message de fin avec vainqueur et durée |
| 11 | Appliqué | Commit `9ccb680` ; page `/suppression-compte` ajoutée |
| 12 | Appliqué | Commit `fd255e7` ; route signalement protégée (401 sans session), page admin présente |
| 13 | Appliqué | Commit `417a780` ; un seul `maintenanceMessage` dans la réponse mobile (contrôle HTTP) |

## Contrôle d'alignement

- Les **36 fichiers** du dossier `fichiers/` de référence existent tous dans le projet.
- Comparaison octet par octet après normalisation des fins de ligne : **0 différence de contenu** (les fichiers de référence sont en `LF`, le dépôt en `CRLF`).
- `tsc --noEmit` : **0 erreur**.
- `bun next build` (production) : **EXIT=0**,routes générées dont `/suppression-compte` (statique).
- Tests HTTP sur le serveur de production (`next start`) :
  - `GET /api/mobile/app-settings` → **200**, un seul `maintenanceMessage`, `minAppVersion` et `forceUpdate` présents ;
  - `GET /api/competitions?with_editions=true` → **200** (avant correctif : 500) ;
  - `GET /suppression-compte` → **200** (avant correctif : 404) ;
  - `GET /competitions/sabre-national` → **200** (slug accepté) ;
  - `GET /ad/messages/reports` → **200** (page de modération présente) ;
  - `POST /api/matches/1/push` sans session → **401** (route protégée) ;
  - `POST /api/mobile/messages/1/report` sans session → **401** (route protégée).
- Les modifications locales antérieures (page `app/(admins)/ad/sub-groups/page.tsx`) ont été préservées et restaurées après application des patches.
- Les dossiers d'outils locaux (`.agents/`, `.claude/`, `.continue/`, `.trae/`, `skills-lock.json`) ne font pas partie de l'application et ne sont pas commités.
