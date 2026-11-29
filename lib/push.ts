// lib/push/index.ts
import admin from './firebase-admin';

/** Canal de notifications créé par l'application mobile (NotificationService). */
const ANDROID_CHANNEL_ID = 'high_importance_channel';

/**
 * Catégories de notifications que l'utilisateur peut activer/couper dans l'app
 * (Paramètres > Notifications). Chaque catégorie = un sujet FCM du même nom.
 */
export type PushCategory = 'live' | 'results' | 'news' | 'transfers';

/**
 * Sujet « marqueur » auquel s'abonnent les versions de l'app qui gèrent les
 * catégories. Les anciennes versions ne sont abonnées qu'à `global`.
 */
const PREFS_MARKER_TOPIC = 'prefs_v2';

/** Tous les sujets FCM utilisés (l'app s'y abonne selon les choix de l'utilisateur). */
export const PUSH_TOPICS = {
  global: 'global',
  prefsMarker: PREFS_MARKER_TOPIC,
  live: 'live',
  results: 'results',
  news: 'news',
  transfers: 'transfers',
} as const;

/**
 * Ce qu'ouvre une notification dans l'app. Les données envoyées ont toujours la
 * forme { type, id, route, category } ; route = écran de l'app à ouvrir.
 * Les anciennes clés (matchId, editionId, url) restent pour les versions déjà
 * installées de l'app.
 */
export type PushTarget =
  | { type: 'match'; matchId: number }
  | { type: 'live'; editionId: number; url: string }
  | { type: 'edition'; editionId: number }
  | { type: 'article'; articleId: number }
  | { type: 'transfer'; transferId: number };

export function pushData(target: PushTarget): Record<string, string> {
  switch (target.type) {
    case 'match':
      return { type: 'match', id: String(target.matchId), route: `match/${target.matchId}`, matchId: String(target.matchId) };
    case 'live':
      return {
        type: 'live',
        id: String(target.editionId),
        route: `edition/${target.editionId}/live`,
        editionId: String(target.editionId),
        url: target.url,
      };
    case 'edition':
      return { type: 'edition', id: String(target.editionId), route: `edition/${target.editionId}`, editionId: String(target.editionId) };
    case 'article':
      return { type: 'article', id: String(target.articleId), route: `article/${target.articleId}` };
    case 'transfer':
      return { type: 'transfer', id: String(target.transferId), route: 'transfers' };
  }
}

/**
 * PUSH_DISABLED=true (dans .env) coupe tout envoi de notification : à utiliser en
 * local quand le site est branché sur la base et le Firebase de production, pour
 * qu'un essai (démarrer un combat, lancer un direct) ne prévienne pas tous les
 * utilisateurs. Les envois sont alors seulement journalisés.
 */
function pushDisabled(what: string): boolean {
  if (process.env.PUSH_DISABLED !== 'true') return false;
  console.info(`🔕 Notification non envoyée (PUSH_DISABLED) : ${what}`);
  return true;
}

export async function sendPushNotification(
  fcmToken: string,
  title: string,
  body: string,
  data: Record<string, string> = {}
) {
  if (pushDisabled(`appareil : ${title}`)) return { success: true, skipped: true };
  try {
    const message = {
      token: fcmToken,
      notification: {
        title,
        body,
      },
      data,
      android: {
        priority: 'high' as const,
        notification: {
          channelId: ANDROID_CHANNEL_ID,
          sound: 'default',
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
          },
        },
      },
    };

    const response = await admin.messaging().send(message);
    console.log('✅ Push envoyée:', response);
    return { success: true, response };
  } catch (error) {
    console.error('❌ Erreur push:', error);
    return { success: false, error };
  }
}

export async function sendPushToTopic(
  topic: string,
  title: string,
  body: string,
  data: Record<string, string> = {}
) {
  if (pushDisabled(`sujet ${topic} : ${title}`)) return { success: true, skipped: true };
  try {
    // Nettoyer le topic (pas de caractères spéciaux)
    const cleanTopic = topic.replace(/[^a-zA-Z0-9-_.]/g, '_');
    
    const message = {
      topic: cleanTopic,
      notification: {
        title,
        body,
      },
      data: {
        ...data,
        click_action: 'FLUTTER_NOTIFICATION_CLICK',
        sound: 'default',
      },
      android: {
        priority: 'high' as const,
        notification: {
          channelId: ANDROID_CHANNEL_ID,
          sound: 'default',
          priority: 'high' as const,
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
            'content-available': 1,
          },
        },
        headers: {
          'apns-priority': '10',
        },
      },
    };

    console.log('📤 Envoi push au topic:', cleanTopic, message);
    const response = await admin.messaging().send(message);
    console.log('✅ Push envoyée au topic:', response);
    return { success: true, response };
  } catch (error) {
    console.error('❌ Erreur push topic:', error);
    return { success: false, error };
  }
}

/**
 * Envoie une notification d'une catégorie donnée en respectant les choix de
 * l'utilisateur, sans couper les anciennes versions de l'app :
 *  - app récente (abonnée à `prefs_v2`) : reçue seulement si la catégorie est activée ;
 *  - ancienne app (abonnée seulement à `global`) : reçue comme avant.
 * FCM n'envoie qu'une fois par appareil même si plusieurs sujets correspondent.
 */
export async function sendPushToCategory(
  category: PushCategory,
  title: string,
  body: string,
  target: PushTarget,
) {
  if (pushDisabled(`catégorie ${category} : ${title}`)) return { success: true, skipped: true };
  const data = pushData(target);
  const condition =
    `'${category}' in topics || ('global' in topics && !('${PREFS_MARKER_TOPIC}' in topics))`;
  try {
    const response = await admin.messaging().send({
      condition,
      notification: { title, body },
      data: { ...data, category },
      android: {
        priority: 'high',
        notification: { channelId: ANDROID_CHANNEL_ID, sound: 'default' },
      },
      apns: { payload: { aps: { sound: 'default' } } },
    });
    console.log(`📤 Push ${category} envoyée`, { type: data.type, id: data.id, response });
    return { success: true, response };
  } catch (error) {
    console.error(`❌ Erreur push catégorie ${category}:`, { type: data.type, id: data.id, error });
    return { success: false, error };
  }
}
