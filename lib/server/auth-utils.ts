// @/lib/server/auth-utils.ts
// Module serveur interne : volontairement SANS 'use server'. Ces fonctions créent ou
// relient des comptes sans contrôle : elles ne doivent pas être appelables du navigateur.
import { getUserByAuthId, withoutPassword } from '@/lib/server/user-queries';
import { query, queryOne } from '@/lib/db/neon-client';
import { UserDocument } from '@/types/user';
import { AccountConflictError } from '@/lib/server/account-errors';
import { User } from 'firebase/auth';


export async function getUserByFirebaseUid(uid: string): Promise<UserDocument | null> {
  try {
    const sql = `SELECT * FROM users WHERE auth_id = $1 AND is_active = true`;
    return withoutPassword(await queryOne<UserDocument>(sql, [uid]));
  } catch (error) {
    console.error('Error getting user by Firebase UID:', error);
    return null;
  }
}

export async function createUserInDatabase(
  firebaseUser: User,
  additionalData: {
    username: string;
    first_name?: string;
    last_name?: string;
    phone_number?: string;
    fcm_token?: string;
  }
): Promise<{ success: boolean; user?: UserDocument; error?: string }> {
  try {
    const { uid, email, displayName, phoneNumber, photoURL } = firebaseUser;

    // Default password hash for Firebase-authenticated users
    const defaultPasswordHash = '$2b$10$DefaultPasswordHashForFirebaseUsers';

    const sql = `
      INSERT INTO users (
        auth_id, email, username, password_hash, fcm_token, first_name, last_name, phone_number,
        profile_picture, role, is_active, is_verified
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `;

    const result = await query<UserDocument>(sql, [
      uid,
      email,
      additionalData.username,
      defaultPasswordHash,
      additionalData.fcm_token || null,
      additionalData.first_name || displayName?.split(' ')[0] || null,
      additionalData.last_name || displayName?.split(' ').slice(1).join(' ') || null,
      additionalData.phone_number || phoneNumber || null,
      photoURL || null,
      'user',
      true,
      false,
    ]);

    return { success: true, user: result[0] };
  } catch (error) {
    console.error('Error creating user in database:', error);
    return {
      success: false,
      error: 'Erreur lors de la création du compte utilisateur'
    };
  }
}

export async function updateLastLogin(uid: string): Promise<void> {
  try {
    const sql = `UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE auth_id = $1`;
    await query(sql, [uid]);
  } catch (error) {
    console.error('Error updating last login:', error);
  }
}

export async function getCompleteUserData(uid: string, firebaseUser?: any): Promise<UserDocument | null> {
  try {
    // Vérifier si l'utilisateur existe déjà
    let user = await getUserByAuthId(uid, {
      with_relations: true,
      relations: {
        with_messages: true,
        with_interactions: true,
        with_notifications: true
      }
    });

    // Si l'utilisateur n'existe pas dans la DB mais est connecté à Firebase, le créer
    if (!user && firebaseUser) {
      console.log('User authenticated in Firebase but not in DB, creating user...');

      const username = `user_${uid.slice(0, 8)}`;
      const createResult = await createUserInDatabase(firebaseUser, {
        username,
        first_name: firebaseUser.displayName?.split(' ')[0] || '',
        last_name: firebaseUser.displayName?.split(' ').slice(1).join(' ') || '',
        phone_number: firebaseUser.phoneNumber || undefined
      });

      if (createResult.success && createResult.user) {
        user = createResult.user as UserDocument;
        console.log('User created successfully in database');
      } else {
        console.error('Failed to create user in database:', createResult.error);
        return null;
      }
    }

    return user as UserDocument | null;
  } catch (error) {
    console.error('Error getting complete user data:', error);
    return null;
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __kokowa_rbac_cache:
    | Map<string, { user: UserDocument; expires: number }>
    | undefined;
}

function getRbacCacheTtlMs(): number {
  const raw = Number(process.env.RBAC_CACHE_TTL_MS);
  if (Number.isFinite(raw) && raw >= 0) return raw;
  return 30_000;
}

function getRbacCache() {
  return (globalThis.__kokowa_rbac_cache ??= new Map());
}

/**
 * Vérifie si un utilisateur a les permissions nécessaires.
 *
 * Un cache mémoire court (30 s par défaut, `RBAC_CACHE_TTL_MS`) évite une
 * requête SQL `users` à chaque requête protégée. Seuls les succès sont mis en
 * cache ; un refus n'est jamais mémorisé, pour ne pas bloquer un utilisateur
 * dont le rôle vient d'être attribué.
 *
 * Contrepartie assumée : une rétrogradation de rôle peut mettre jusqu'à
 * `RBAC_CACHE_TTL_MS` à être prise en compte.
 */
export async function checkUserPermissions(
  uid: string,
  requiredRoles: string[]
): Promise<{ hasPermission: boolean; user?: UserDocument }> {
  try {
    const ttl = getRbacCacheTtlMs();
    const cacheKey = `${uid}:${[...requiredRoles].sort().join(",")}`;
    const now = Date.now();

    if (ttl > 0) {
      const cached = getRbacCache().get(cacheKey);
      if (cached && cached.expires > now) {
        return {
          hasPermission: requiredRoles.includes(cached.user.role),
          user: cached.user,
        };
      }
    }

    const user = await getUserByFirebaseUid(uid);
    if (!user) {
      return { hasPermission: false };
    }

    // Pour l'instant, on vérifie seulement le rôle
    // Tu peux étendre cette logique avec un système de permissions plus complexe
    const hasPermission = requiredRoles.includes(user.role);

    if (hasPermission && ttl > 0) {
      getRbacCache().set(cacheKey, { user, expires: now + ttl });
    }

    return { hasPermission, user };
  } catch (error) {
    console.error('Error checking user roles:', error);
    return { hasPermission: false };
  }
}


const USER_COLUMNS =
  "id, auth_id, username, email, role, first_name, last_name, profile_picture, is_active, is_verified, created_at";

/** « Hama Abdou » -> « hama_abdou » (lettres, chiffres et _ seulement, 40 car. max). */
function slugUsername(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

/** Nom d'utilisateur libre : le souhaité, sinon suffixé (« @abdoul_4821 »). */
async function availableUsername(wanted: string, uid: string): Promise<string> {
  const base = slugUsername(wanted) || `user_${uid.slice(0, 8).toLowerCase()}`;
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate =
      attempt === 0 ? `@${base}` : `@${base.slice(0, 40)}_${Math.floor(1000 + Math.random() * 9000)}`;
    const taken = await queryOne<{ id: number }>(`SELECT id FROM users WHERE username = $1`, [candidate]);
    if (!taken) return candidate;
  }
  return `@user_${uid.slice(0, 12).toLowerCase()}`;
}

/**
 * Retrouve ou crée l'utilisateur de la base à partir du compte Firebase.
 * - même compte Firebase (auth_id) : renvoyé tel quel ;
 * - e-mail déjà en base sous un autre compte : relié seulement si Firebase a
 *   vérifié l'e-mail (sinon n'importe qui pourrait prendre le compte d'un autre) ;
 * - nouveau : nom d'utilisateur rendu unique au lieu de faire échouer l'insertion.
 */
export async function getOrCreateUserFromFirebase(firebaseUser: {
  uid: string;
  email?: string;
  displayName?: string;
  photoURL?: string;
  emailVerified?: boolean;
  username?: string;
  firstName?: string;
  lastName?: string;
}): Promise<UserDocument> {
  // 1. Même compte Firebase
  const existing = await queryOne<UserDocument>(`SELECT ${USER_COLUMNS} FROM users WHERE auth_id = $1`, [
    firebaseUser.uid,
  ]);
  if (existing) {
    if (existing.is_active === false) {
      throw new AccountConflictError("Ce compte a été désactivé. Contactez le support KOKOWA TV.");
    }
    await query(`UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1`, [existing.id!]);
    return existing;
  }

  const email = firebaseUser.email?.trim().toLowerCase() || null;
  if (!email) {
    throw new AccountConflictError("Une adresse e-mail est nécessaire pour créer un compte.");
  }

  // 2. E-mail déjà utilisé par un autre compte
  const byEmail = await queryOne<UserDocument>(`SELECT ${USER_COLUMNS} FROM users WHERE lower(email) = $1`, [email]);
  if (byEmail) {
    if (!firebaseUser.emailVerified) {
      throw new AccountConflictError(
        "Cet e-mail est déjà associé à un compte KOKOWA TV. Connectez-vous avec ce compte ou utilisez une autre adresse.",
      );
    }
    const relinked = await query<UserDocument>(
      `UPDATE users SET auth_id = $1, is_active = true, last_login = CURRENT_TIMESTAMP WHERE id = $2 RETURNING ${USER_COLUMNS}`,
      [firebaseUser.uid, byEmail.id!],
    );
    return relinked[0];
  }

  // 3. Nouveau compte
  const nameParts = (firebaseUser.displayName || "").trim().split(/\s+/).filter(Boolean);
  const firstName = firebaseUser.firstName?.trim() || nameParts[0] || "";
  const lastName = firebaseUser.lastName?.trim() || nameParts.slice(1).join(" ") || "";
  const wanted = firebaseUser.username || [firstName, lastName].filter(Boolean).join("_");

  for (let attempt = 0; attempt < 3; attempt++) {
    const username = await availableUsername(wanted, firebaseUser.uid);
    try {
      const inserted = await query<UserDocument>(
        `INSERT INTO users (auth_id, email, username, password_hash, role, first_name, last_name, profile_picture, is_active, is_verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING ${USER_COLUMNS}`,
        [
          firebaseUser.uid,
          email,
          username,
          "firebase_auth",
          "user",
          firstName,
          lastName,
          firebaseUser.photoURL || null,
          true,
          firebaseUser.emailVerified || false,
        ],
      );
      if (inserted?.[0]) return inserted[0];
    } catch (error: any) {
      // Course entre deux inscriptions sur le même nom : on réessaie avec un autre.
      if (error?.code === "23505" && String(error?.constraint || error?.detail || "").includes("username")) continue;
      throw error;
    }
  }
  throw new Error("Erreur création utilisateur");
}