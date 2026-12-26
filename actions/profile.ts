"use server";

import { z } from "zod";
import { query, queryOne } from "@/lib/db/neon-client";
import { requireUser } from "@/lib/server/action-guard";

export interface Favorite {
  type: "fighter" | "region" | "article" | "match";
  id: number;
  title: string;
  image: string | null;
  href: string;
}

/** Ce que l'utilisateur connecté aime ou suit, du plus récent au plus ancien. */
export async function getMyFavorites(): Promise<Favorite[]> {
  const user = await requireUser();
  return query<Favorite>(
    `WITH mine AS (
       SELECT entity_type, entity_id, MAX(created_at) AS at
       FROM interactions
       WHERE user_id = $1 AND interaction_type IN ('like', 'follow')
       GROUP BY entity_type, entity_id
     )
     SELECT type, id, title, image, href FROM (
       SELECT 'fighter' AS type, f.id, TRIM(CONCAT(f.first_name, ' ', f.last_name)) AS title,
         f.profile_image AS image, '/fighters/' || f.id AS href, mine.at
       FROM mine JOIN fighters f ON mine.entity_type = 'fighter' AND f.id = mine.entity_id
       WHERE f.is_active
       UNION ALL
       SELECT 'region', r.id, r.name, r.flag_image, '/regions/' || r.id, mine.at
       FROM mine JOIN regions r ON mine.entity_type = 'region' AND r.id = mine.entity_id
       UNION ALL
       SELECT 'article', a.id, a.title, a.featured_image, '/articles/' || a.slug, mine.at
       FROM mine JOIN articles a ON mine.entity_type = 'article' AND a.id = mine.entity_id
       WHERE a.status = 'published'
       UNION ALL
       SELECT 'match', m.id,
         CONCAT(COALESCE(f1.last_name, 'À déterminer'), ' contre ', COALESCE(f2.last_name, 'À déterminer')),
         NULL, '/matches/' || m.id, mine.at
       FROM mine JOIN matches m ON mine.entity_type = 'match' AND m.id = mine.entity_id
       LEFT JOIN fighters f1 ON f1.id = m.fighter1_id
       LEFT JOIN fighters f2 ON f2.id = m.fighter2_id
       WHERE m.is_active
     ) favorites
     ORDER BY at DESC
     LIMIT 60`,
    [Number(user.user_id)],
  );
}

const optionalText = (max: number) =>
  z.string().trim().max(max, `${max} caractères au maximum`).transform((value) => value || null);

const profileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "3 caractères au minimum")
    .max(50, "50 caractères au maximum")
    .regex(/^@?[\p{L}\p{N}._ -]+$/u, "Lettres, chiffres, espaces, points et tirets seulement"),
  first_name: optionalText(50),
  last_name: optionalText(50),
  phone_number: optionalText(20).refine((value) => !value || /^\+?[\d\s().-]{6,20}$/.test(value), "Numéro invalide"),
  bio: optionalText(500),
});

export type ProfileInput = z.input<typeof profileSchema>;
export type ProfileErrors = Partial<Record<keyof ProfileInput, string>>;

/** Modifie la fiche de l'appelant. Le rôle, l'e-mail et le statut ne passent jamais par ici. */
export async function updateMyProfile(
  input: ProfileInput,
): Promise<{ success: true } | { success: false; error: string; fields?: ProfileErrors }> {
  try {
    const user = await requireUser();
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) {
      const fields: ProfileErrors = {};
      for (const issue of parsed.error.issues) {
        fields[issue.path[0] as keyof ProfileInput] ??= issue.message;
      }
      return { success: false, error: "Certains champs sont à corriger.", fields };
    }

    const { username, first_name, last_name, phone_number, bio } = parsed.data;
    const taken = await queryOne(
      "SELECT 1 FROM users WHERE username = $1 AND id <> $2",
      [username, Number(user.user_id)],
    );
    if (taken) {
      const message = "Ce nom d'utilisateur est déjà pris.";
      return { success: false, error: message, fields: { username: message } };
    }

    await query(
      `UPDATE users
       SET username = $2, first_name = $3, last_name = $4, phone_number = $5, bio = $6,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [Number(user.user_id), username, first_name, last_name, phone_number, bio],
    );
    return { success: true };
  } catch (error) {
    console.error("updateMyProfile:", error);
    return { success: false, error: "Vos modifications n'ont pas pu être enregistrées. Réessayez." };
  }
}
