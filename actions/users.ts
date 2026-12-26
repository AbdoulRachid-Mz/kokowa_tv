// @/actions/users.ts
'use server';

import { query, queryOne } from '@/lib/db/neon-client';
import { ActionAuthError, requireAdmin, requireStaff } from '@/lib/server/action-guard';
import { withoutPassword } from '@/lib/server/user-queries';
import { revalidatePath } from 'next/cache';
import { User, UserFilters, PaginatedResponse } from '@/types';
import { USER_ROLES, type UserRole } from '@/lib/user-roles';

export async function getUsers(
  filters: UserFilters = {}
): Promise<PaginatedResponse<User>> {
  await requireStaff(); // lecture réservée à l'équipe
  try {
    const {
      search = '',
      page = 1,
      limit = 20,
      role,
      is_active,
      is_verified,
      country,
      date_from,
      date_to,
      with_profile = false,
      with_permissions = false,
      with_interactions = false,
      with_messages = false
    } = filters;

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    const selectFields = ['u.*'];
    const joinClauses: string[] = [];

    // Filtre de recherche
    if (search) {
      whereClause += ` AND (
        u.username ILIKE $${params.length + 1} OR 
        u.email ILIKE $${params.length + 1} OR 
        u.first_name ILIKE $${params.length + 1} OR 
        u.last_name ILIKE $${params.length + 1}
      )`;
      params.push(`%${search}%`);
    }

    // Filtres supplémentaires
    if (role) {
      whereClause += ` AND u.role = $${params.length + 1}`;
      params.push(role);
    }

    if (is_active !== undefined) {
      whereClause += ` AND u.is_active = $${params.length + 1}`;
      params.push(is_active);
    }

    if (is_verified !== undefined) {
      whereClause += ` AND u.is_verified = $${params.length + 1}`;
      params.push(is_verified);
    }

    if (country) {
      whereClause += ` AND u.country = $${params.length + 1}`;
      params.push(country);
    }

    if (date_from) {
      whereClause += ` AND u.created_at >= $${params.length + 1}`;
      params.push(date_from);
    }

    if (date_to) {
      whereClause += ` AND u.created_at <= $${params.length + 1}`;
      params.push(date_to);
    }

    // Gestion des relations
    if (with_profile) {
      selectFields.push(`
        COALESCE(
          JSONB_BUILD_OBJECT(
            'id', u.id,
            'username', u.username,
            'email', u.email,
            'first_name', u.first_name,
            'last_name', u.last_name,
            'profile_picture', u.profile_picture,
            'bio', u.bio,
            'country', u.country,
            'role', u.role,
            'is_verified', u.is_verified,
            'last_login', u.last_login,
            'created_at', u.created_at
          ), '{}'::jsonb
        ) as profile
      `);
    }

    if (with_permissions) {
      selectFields.push(`
        COALESCE(
          JSONB_BUILD_OBJECT(
            'role', u.role,
            'is_active', u.is_active,
            'is_verified', u.is_verified
          ), '{}'::jsonb
        ) as permissions
      `);
    }

    if (with_interactions) {
      joinClauses.push(`
        LEFT JOIN (
          SELECT 
            user_id,
            JSONB_AGG(
              JSONB_BUILD_OBJECT(
                'entity_type', entity_type,
                'entity_id', entity_id,
                'interaction_type', interaction_type,
                'created_at', created_at
              )
            ) as interactions
          FROM interactions
          GROUP BY user_id
        ) i ON i.user_id = u.id
      `);
      selectFields.push(`COALESCE(i.interactions, '[]'::jsonb) as interactions`);
    }

    if (with_messages) {
      joinClauses.push(`
        LEFT JOIN (
          SELECT 
            author_id,
            JSONB_AGG(
              JSONB_BUILD_OBJECT(
                'id', id,
                'content', content,
                'message_type', message_type,
                'entity_type', entity_type,
                'entity_id', entity_id,
                'created_at', created_at
              )
            ) as messages
          FROM messages
          WHERE is_deleted = false
          GROUP BY author_id
        ) m ON m.author_id = u.id
      `);
      selectFields.push(`COALESCE(m.messages, '[]'::jsonb) as messages`);
    }

    // Requête pour le total
    const countSql = `
      SELECT COUNT(*) as total
      FROM users u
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
      FROM users u
      ${joinClauses.join(' ')}
      ${whereClause}
      ORDER BY u.created_at DESC, u.username ASC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const data = await query<User>(
      dataSql, 
      [...params, validatedLimit, offset]
    );

    return {
      data: data.map(withoutPassword),
      pagination: {
        page: validatedPage,
        limit: validatedLimit,
        total,
        totalPages
      }
    };
  } catch (error) {
    console.error('Error in getUsers:', error);
    throw new Error('Erreur lors de la récupération des utilisateurs');
  }
}

export async function getUserIdFromAuthId(authId?: string | null): Promise<number | undefined> {
  if (!authId) return undefined;
  
  try {
    const result = await queryOne<{ id: number }>(
      'SELECT id FROM users WHERE auth_id = $1',
      [authId]
    );
    return result?.id;
  } catch (error) {
    console.error('Error getting user ID from auth ID:', error);
    return undefined;
  }
}

export async function getUserStats() {
  await requireStaff(); // lecture réservée à l'équipe
  try {
    const sql = `
      SELECT 
        COUNT(*) as total_users,
        COUNT(*) FILTER (WHERE is_active = true) as active_users,
        COUNT(*) FILTER (WHERE is_verified = true) as verified_users,
        COUNT(*) FILTER (WHERE role = 'admin') as admin_count,
        COUNT(*) FILTER (WHERE role = 'editor') as editor_count,
        COUNT(*) FILTER (WHERE role = 'moderator') as moderator_count,
        COUNT(*) FILTER (WHERE role = 'fighter_manager') as fighter_manager_count,
        COUNT(*) FILTER (WHERE role = 'user') as user_count,
        AVG(EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - created_at))/86400)::integer as avg_account_age_days,
        MAX(last_login) as last_activity
      FROM users
    `;
    
    const result = await queryOne<{
      total_users: string;
      active_users: string;
      verified_users: string;
      admin_count: string;
      editor_count: string;
      moderator_count: string;
      fighter_manager_count: string;
      user_count: string;
      avg_account_age_days: string;
      last_activity: string;
    }>(sql);
    
    return {
      total_users: parseInt(result?.total_users ?? '0'),
      active_users: parseInt(result?.active_users ?? '0'),
      verified_users: parseInt(result?.verified_users ?? '0'),
      admin_count: parseInt(result?.admin_count ?? '0'),
      editor_count: parseInt(result?.editor_count ?? '0'),
      moderator_count: parseInt(result?.moderator_count ?? '0'),
      fighter_manager_count: parseInt(result?.fighter_manager_count ?? '0'),
      user_count: parseInt(result?.user_count ?? '0'),
      avg_account_age_days: parseInt(result?.avg_account_age_days ?? '0'),
      last_activity: result?.last_activity || null,
    };
  } catch (error) {
    console.error('Error in getUserStats:', error);
    return {
      total_users: 0,
      active_users: 0,
      verified_users: 0,
      admin_count: 0,
      editor_count: 0,
      moderator_count: 0,
      fighter_manager_count: 0,
      user_count: 0,
      avg_account_age_days: 0,
      last_activity: null,
    };
  }
}

export async function getUsersForSelect() {
  await requireStaff(); // lecture réservée à l'équipe
  try {
    const sql = `
      SELECT id, username, email, first_name, last_name, role, is_active
      FROM users 
      WHERE is_active = true
      ORDER BY username ASC
    `;
    
    return await query<{ 
      id: number; 
      username: string;
      email: string;
      first_name?: string;
      last_name?: string;
      role: string;
      is_active: boolean;
    }>(sql);
  } catch (error) {
    console.error('Error in getUsersForSelect:', error);
    return [];
  }
}

export interface UserActivity {
  kind: 'like' | 'follow' | 'bookmark' | 'view' | 'share' | 'comment';
  entity_type: string | null;
  entity_id: number | null;
  /** Nom du lutteur, titre de l'article… ; null si l'élément n'existe plus */
  title: string | null;
  /** Texte du commentaire */
  content: string | null;
  created_at: string;
}

export interface UserDetails {
  user: Pick<
    User,
    | 'id' | 'username' | 'email' | 'role' | 'first_name' | 'last_name' | 'profile_picture' | 'bio'
    | 'phone_number' | 'country' | 'is_active' | 'is_verified' | 'last_login' | 'created_at'
  >;
  counts: { likes: number; follows: number; comments: number; articles: number };
  activity: UserActivity[];
  /** Fiche de l'administrateur connecté : il ne peut ni changer son rôle ni se désactiver */
  isSelf: boolean;
}

/** Fiche complète d'un compte pour l'administration ; null s'il n'existe pas. */
export async function getUserDetails(id: number): Promise<UserDetails | null> {
  const admin = await requireAdmin();
  if (!Number.isInteger(id) || id <= 0) return null;

  const [user, counts, activity] = await Promise.all([
    queryOne<UserDetails['user']>(
      `SELECT id, username, email, role, first_name, last_name, profile_picture, bio, phone_number, country,
              is_active, is_verified, last_login, created_at
       FROM users WHERE id = $1`,
      [id],
    ),
    queryOne<UserDetails['counts']>(
      `SELECT
         (SELECT COUNT(*)::int FROM interactions WHERE user_id = $1 AND interaction_type = 'like') AS likes,
         (SELECT COUNT(*)::int FROM interactions WHERE user_id = $1 AND interaction_type = 'follow') AS follows,
         (SELECT COUNT(*)::int FROM messages
           WHERE author_id = $1 AND message_type <> 'direct_message' AND is_deleted = false) AS comments,
         (SELECT COUNT(*)::int FROM articles WHERE author_id = $1) AS articles`,
      [id],
    ),
    // Les messages privés n'apparaissent pas : seuls les commentaires publics sont repris
    query<UserActivity>(
      `SELECT recent.kind, recent.entity_type, recent.entity_id, recent.content, recent.created_at,
              CASE recent.entity_type
                WHEN 'fighter' THEN (SELECT TRIM(CONCAT(f.first_name, ' ', f.last_name)) FROM fighters f WHERE f.id = recent.entity_id)
                WHEN 'region' THEN (SELECT r.name FROM regions r WHERE r.id = recent.entity_id)
                WHEN 'article' THEN (SELECT a.title FROM articles a WHERE a.id = recent.entity_id)
                WHEN 'video' THEN (SELECT v.title FROM videos v WHERE v.id = recent.entity_id)
              END AS title
       FROM (
         SELECT i.interaction_type AS kind, i.entity_type, i.entity_id, NULL::text AS content, i.created_at
         FROM interactions i WHERE i.user_id = $1
         UNION ALL
         SELECT 'comment', m.entity_type, m.entity_id, LEFT(m.content, 300), m.created_at
         FROM messages m
         WHERE m.author_id = $1 AND m.message_type IS DISTINCT FROM 'direct_message' AND m.is_deleted = false
       ) recent
       ORDER BY recent.created_at DESC
       LIMIT 20`,
      [id],
    ),
  ]);

  if (!user) return null;
  return {
    user,
    counts: counts ?? { likes: 0, follows: 0, comments: 0, articles: 0 },
    activity,
    isSelf: Number(admin.user_id) === user.id,
  };
}

type AccountResult = { success: true } | { success: false; error: string };

/**
 * Modifie le compte de quelqu'un d'autre. Un administrateur ne peut pas toucher au sien :
 * il reste donc toujours au moins un administrateur actif.
 */
async function updateAccount(id: number, column: 'role' | 'is_active', value: string | boolean): Promise<AccountResult> {
  try {
    const admin = await requireAdmin();
    if (Number(admin.user_id) === id) {
      return { success: false, error: 'Vous ne pouvez pas modifier votre propre accès.' };
    }
    const updated = await query<{ id: number }>(
      `UPDATE users SET ${column} = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id`,
      [id, value],
    );
    if (updated.length === 0) return { success: false, error: "Ce compte n'existe plus." };
    revalidatePath('/ad/users');
    return { success: true };
  } catch (error) {
    console.error('updateAccount:', error);
    const message = error instanceof ActionAuthError ? error.message : "La modification n'a pas pu être enregistrée. Réessayez.";
    return { success: false, error: message };
  }
}

export async function changeUserRole(id: number, role: UserRole): Promise<AccountResult> {
  if (!USER_ROLES.includes(role)) return { success: false, error: 'Rôle inconnu.' };
  return updateAccount(id, 'role', role);
}

/** Un compte désactivé ne peut plus se connecter ; ses données sont conservées. */
export async function setUserActive(id: number, isActive: boolean): Promise<AccountResult> {
  return updateAccount(id, 'is_active', Boolean(isActive));
}
