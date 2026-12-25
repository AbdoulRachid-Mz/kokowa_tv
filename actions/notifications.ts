// @/actions/notifications.ts
'use server';
import { requireStaff } from "@/lib/server/action-guard";
import { requireSelfOrStaff } from "@/lib/server/access";

import { query, queryOne } from '@/lib/db/neon-client';
import { notificationSchema } from '@/validation/schemas';
import { ZodError } from 'zod';
import { revalidatePath } from 'next/cache';
import { Notification, NotificationFilters, PaginatedResponse } from '@/types';
import { sendPushNotification, sendPushToTopic } from '@/lib/push';

export async function getNotifications(
  filters: NotificationFilters = {}
): Promise<PaginatedResponse<Notification>> {
  // Sans user_id : toutes les notifications, donc équipe uniquement.
  await requireSelfOrStaff(filters.user_id);
  try {
    const {
      user_id,
      notification_type,
      is_read,
      priority,
      search = '',
      page = 1,
      limit = 20,
      with_user = true,
    } = filters;

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    const selectFields: string[] = ['n.*'];
    const joins: string[] = [];

    // Filtres de base
    if (user_id) {
      whereClause += ` AND n.user_id = $${params.length + 1}`;
      params.push(user_id);
    }

    if (notification_type) {
      whereClause += ` AND n.notification_type = $${params.length + 1}`;
      params.push(notification_type);
    }

    if (is_read !== undefined) {
      whereClause += ` AND n.is_read = $${params.length + 1}`;
      params.push(is_read);
    }

    if (priority) {
      whereClause += ` AND n.priority = $${params.length + 1}`;
      params.push(priority);
    }

    if (search) {
      whereClause += ` AND (
        n.title ILIKE $${params.length + 1} 
        OR n.message ILIKE $${params.length + 1}
      )`;
      params.push(`%${search}%`);
    }

    // Filtrer les notifications expirées
    whereClause += ` AND (n.expires_at IS NULL OR n.expires_at > CURRENT_TIMESTAMP)`;

    // Jointures pour les relations
    if (with_user) {
      selectFields.push(`
        JSON_BUILD_OBJECT(
          'id', u.id,
          'username', u.username,
          'first_name', u.first_name,
          'last_name', u.last_name,
          'profile_picture', u.profile_picture
        ) as user
      `);
      joins.push('LEFT JOIN users u ON n.user_id = u.id');
    }

    // Requête pour le total
    const countSql = `
      SELECT COUNT(*) as total
      FROM notifications n
      ${joins.join(' ')}
      ${whereClause}
    `;

    const countResult = await query<{ total: string }>(countSql, params);
    const total = parseInt(countResult[0]?.total ?? '0');

    // Pagination
    const validatedPage = Math.max(1, page);
    const validatedLimit = Math.max(1, Math.min(100, limit));
    const offset = (validatedPage - 1) * validatedLimit;
    const totalPages = Math.ceil(total / validatedLimit);

    // Requête principale
    const dataSql = `
      SELECT ${selectFields.join(', ')}
      FROM notifications n
      ${joins.join(' ')}
      ${whereClause}
      ORDER BY 
        CASE 
          WHEN n.priority = 'high' THEN 1
          WHEN n.priority = 'medium' THEN 2
          ELSE 3
        END,
        n.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const data = await query<Notification>(
      dataSql, 
      [...params, validatedLimit, offset]
    );

    return {
      data,
      pagination: {
        page: validatedPage,
        limit: validatedLimit,
        total,
        totalPages
      }
    };
  } catch (error) {
    console.error('Error in getNotifications:', error);
    throw new Error('Erreur lors de la récupération des notifications');
  }
}

export async function getNotificationById(id: number, options: { 
  with_relations?: boolean 
} = {}) {
  try {
    const { with_relations = true } = options;
    
    let sql = 'SELECT * FROM notifications WHERE id = $1';
    const params: any[] = [id];

    if (with_relations) {
      sql = `
        SELECT 
          n.*,
          JSON_BUILD_OBJECT(
            'id', u.id,
            'username', u.username,
            'first_name', u.first_name,
            'last_name', u.last_name,
            'profile_picture', u.profile_picture
          ) as user
        FROM notifications n
        LEFT JOIN users u ON n.user_id = u.id
        WHERE n.id = $1
      `;
    }

    const result = await queryOne<Notification>(sql, params);
    
    if (!result) {
      throw new Error('Notification non trouvée');
    }

    await requireSelfOrStaff(result.user_id);
    return result;
  } catch (error) {
    console.error('Error in getNotificationById:', error);
    throw error;
  }
}


/** Lit le formulaire ; un champ facultatif vide compte comme absent. */
function parseNotification(formData: FormData) {
  const text = (key: string) => String(formData.get(key) ?? '').trim() || undefined;
  const number = (key: string) => (text(key) ? Number(text(key)) : undefined);
  return notificationSchema.parse({
    user_id: number('user_id'),
    title: text('title'),
    message: text('message'),
    notification_type: text('notification_type'),
    entity_type: text('entity_type'),
    entity_id: number('entity_id'),
    action_url: text('action_url'),
    priority: text('priority'),
    is_read: text('is_read') === 'true',
    expires_at: text('expires_at'),
  });
}

export async function createNotification(formData: FormData) {
  await requireStaff(); // accès contrôlé côté serveur
  try {
    const validatedData = parseNotification(formData);

    const sql = `
      INSERT INTO notifications (
        user_id, title, message, notification_type, entity_type,
        entity_id, action_url, priority, expires_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `;
    
    const result = await query<{ id: number }>(sql, [
      validatedData.user_id,
      validatedData.title,
      validatedData.message,
      validatedData.notification_type,
      validatedData.entity_type || null,
      validatedData.entity_id || null,
      validatedData.action_url || null,
      validatedData.priority,
      validatedData.expires_at || null,
    ]);

    // Send push notification to the user's topic
    if (validatedData.notification_type === 'match_update' && validatedData.entity_type === 'match') {
      await sendPushToTopic(
        `match_${validatedData.entity_id}`,
        validatedData.title,
        validatedData.message,
        {
          notificationId: result[0].id.toString(),
          type: validatedData.notification_type,
        }
      );
    } else {
      // Fallback to user token
      const user = await queryOne<{ fcm_token: string }>(
        `SELECT fcm_token FROM users WHERE id = $1`,
        [validatedData.user_id]
      );

      if (user?.fcm_token) {
        await sendPushNotification(
          user.fcm_token,
          validatedData.title,
          validatedData.message,
          {
            notificationId: result[0].id.toString(),
            type: validatedData.notification_type,
          }
        );
      }
    }

    revalidatePath('/ad/notifications');
    return { 
      success: true, 
      id: result[0].id,
      message: 'Notification créée avec succès'
    };
  } catch (error) {
    if (error instanceof ZodError) throw error;
    console.error('Error in createNotification:', error);
    throw new Error('Erreur lors de la création de la notification');
  }
}


/** Corrige une notification existante, sans la renvoyer sur les téléphones. */
export async function updateNotification(id: number, formData: FormData) {
  await requireStaff(); // accès contrôlé côté serveur
  const data = parseNotification(formData);
  const updated = await queryOne<{ id: number }>(
    `UPDATE notifications
     SET user_id = $1, title = $2, message = $3, notification_type = $4, entity_type = $5,
         entity_id = $6, action_url = $7, priority = $8, expires_at = $9,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $10
     RETURNING id`,
    [
      data.user_id,
      data.title,
      data.message,
      data.notification_type,
      data.entity_type ?? null,
      data.entity_id ?? null,
      data.action_url ?? null,
      data.priority,
      data.expires_at ?? null,
      id,
    ],
  );
  if (!updated) throw new Error('Notification non trouvée');

  revalidatePath('/ad/notifications');
  return { success: true, id, message: 'Notification modifiée avec succès' };
}

export interface NotificationStats {
  total: number;
  unread: number;
  read: number;
  expired: number;
  highPriority: number;
}

/** Compteurs de l'écran « Notifications » de l'administration. */
export async function getNotificationStats(): Promise<NotificationStats> {
  await requireStaff();
  const row = await queryOne<NotificationStats>(`
    SELECT
      COUNT(*)::int AS total,
      (COUNT(*) FILTER (WHERE is_read IS NOT TRUE))::int AS unread,
      (COUNT(*) FILTER (WHERE is_read))::int AS read,
      (COUNT(*) FILTER (WHERE expires_at <= CURRENT_TIMESTAMP))::int AS expired,
      (COUNT(*) FILTER (WHERE priority = 'high'))::int AS "highPriority"
    FROM notifications
  `);
  return row!;
}

/** Marque comme lues les notifications de tous les utilisateurs (équipe uniquement). */
export async function markEveryNotificationAsRead() {
  await requireStaff(); // accès contrôlé côté serveur
  await query(
    `UPDATE notifications SET is_read = true, updated_at = CURRENT_TIMESTAMP
     WHERE is_read IS NOT TRUE`,
  );
  revalidatePath('/ad/notifications');
  return { success: true, message: 'Toutes les notifications sont marquées comme lues' };
}

export async function markNotificationAsRead(id: number) {
  await getNotificationById(id, { with_relations: false }); // vérifie le propriétaire
  try {
    const sql = `
      UPDATE notifications 
      SET is_read = true, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;
    
    await query(sql, [id]);

    revalidatePath('/ad/notifications');
    return { success: true, message: 'Notification marquée comme lue' };
  } catch (error) {
    console.error('Error in markNotificationAsRead:', error);
    throw new Error('Erreur lors du marquage de la notification comme lue');
  }
}

export async function markAllNotificationsAsRead(userId: number) {
  await requireSelfOrStaff(userId);
  try {
    const sql = `
      UPDATE notifications 
      SET is_read = true, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1 AND is_read = false
    `;
    
    await query(sql, [userId]);

    revalidatePath('/ad/notifications');
    return { success: true, message: 'Toutes les notifications marquées comme lues' };
  } catch (error) {
    console.error('Error in markAllNotificationsAsRead:', error);
    throw new Error('Erreur lors du marquage des notifications comme lues');
  }
}

export async function deleteNotification(id: number) {
  await getNotificationById(id, { with_relations: false }); // vérifie le propriétaire
  try {
    const sql = 'DELETE FROM notifications WHERE id = $1';
    await query(sql, [id]);

    revalidatePath('/ad/notifications');
    return { 
      success: true, 
      message: 'Notification supprimée avec succès' 
    };
  } catch (error) {
    console.error('Error in deleteNotification:', error);
    throw new Error('Erreur lors de la suppression de la notification');
  }
}

export async function getUserNotifications(userId: number, filters: Omit<NotificationFilters, 'user_id'> = {}) {
  return getNotifications({ ...filters, user_id: userId });
}

export async function getUnreadNotificationsCount(userId: number) {
  await requireSelfOrStaff(userId);
  try {
    const sql = `
      SELECT COUNT(*) as count
      FROM notifications
      WHERE user_id = $1 AND is_read = false 
        AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
    `;

    const result = await query<{ count: string }>(sql, [userId]);
    return parseInt(result[0]?.count ?? '0');
  } catch (error) {
    console.error('Error in getUnreadNotificationsCount:', error);
    return 0;
  }
}
