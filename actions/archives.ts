// @/actions/archives.ts
// archives
"use server";
import { requireStaff } from "@/lib/server/action-guard";

import { query, queryOne } from "@/lib/db/neon-client";
import { revalidatePath } from "next/cache";
import { fighterAchievementSchema, type FighterAchievementInput } from "@/validation/schemas";
import type { ArchiveFighterAchievementFilters, PaginatedResponse } from "@/types";

/** Tris proposés à l'écran ; seules ces valeurs atteignent la requête SQL. */
const SORTS: Record<string, string> = {
  newest: "faa.created_at DESC, faa.id DESC",
  oldest: "faa.created_at ASC, faa.id ASC",
  year_desc: "faa.year DESC, faa.id DESC",
  year_asc: "faa.year ASC, faa.id ASC",
};

export async function getArchiveFighterAchievements(
  filters: ArchiveFighterAchievementFilters = {},
): Promise<PaginatedResponse<any>> {
  try {
    const {
      search = "",
      page = 1,
      limit = 20,
      fighter_id,
      region_id,
      edition_id,
      year,
      position,
      date_from,
      date_to,
      with_fighter = false,
      with_region = false,
      with_edition = false,
      sort,
    } = filters;

    let whereClause = "WHERE 1=1";
    const params: any[] = [];
    const selectFields = ["faa.*"];

    // Filtre de recherche (sur le titre ou la description)
    if (search) {
      whereClause += ` AND (
        faa.title ILIKE $${params.length + 1} OR
        faa.description ILIKE $${params.length + 1} OR
        EXISTS (
          SELECT 1 FROM fighters s
          WHERE s.id = faa.fighter_id
            AND CONCAT_WS(' ', s.first_name, s.last_name, s.nickname) ILIKE $${params.length + 1}
        )
      )`;
      params.push(`%${search}%`);
    }

    if (fighter_id !== undefined) {
      whereClause += ` AND faa.fighter_id = $${params.length + 1}`;
      params.push(fighter_id);
    }

    if (region_id !== undefined) {
      whereClause += ` AND faa.region_id = $${params.length + 1}`;
      params.push(region_id);
    }

    if (edition_id !== undefined) {
      whereClause += ` AND faa.edition_id = $${params.length + 1}`;
      params.push(edition_id);
    }

    if (year !== undefined) {
      whereClause += ` AND faa.year = $${params.length + 1}`;
      params.push(year);
    }

    if (position) {
      whereClause += ` AND faa.position = $${params.length + 1}`;
      params.push(position);
    }

    if (date_from) {
      whereClause += ` AND DATE(faa.created_at) >= $${params.length + 1}`;
      params.push(date_from);
    }

    if (date_to) {
      whereClause += ` AND DATE(faa.created_at) <= $${params.length + 1}`;
      params.push(date_to);
    }

    // Jointures optionnelles
    if (with_fighter) {
      selectFields.push(`
        JSON_BUILD_OBJECT(
          'id', f.id,
          'first_name', f.first_name,
          'last_name', f.last_name,
          'nickname', f.nickname
        ) as fighter
      `);
    }

    if (with_region) {
      selectFields.push(`
        JSON_BUILD_OBJECT(
          'id', r.id,
          'name', r.name,
          'code', r.code,
          'color', r.color,
          'flag_image', r.flag_image
        ) as region
      `);
    }

    if (with_edition) {
      selectFields.push(`
        JSON_BUILD_OBJECT(
          'id', ce.id,
          'theme', ce.theme,
          'year', ce.year,
          'edition_number', ce.edition_number,
          'start_date', ce.start_date,
          'end_date', ce.end_date,
          'competition_id', ce.competition_id
        ) as edition
      `);
    }

    // Requête pour le total
    const countSql = `
      SELECT COUNT(*) as total
      FROM fighter_achievements faa
      ${whereClause}
    `;

    const countResult = await query<{ total: string }>(countSql, params);
    const total = parseInt(countResult[0]?.total ?? "0");

    // Pagination
    const validatedPage = Math.max(1, page);
    const validatedLimit = Math.max(1, Math.min(100, limit));
    const offset = (validatedPage - 1) * validatedLimit;
    const totalPages = Math.ceil(total / validatedLimit);

    // Requête principale
    const dataSql = `
      SELECT ${selectFields.join(", ")}
      FROM fighter_achievements faa
      ${with_fighter ? "LEFT JOIN fighters f ON faa.fighter_id = f.id" : ""}
      ${with_region ? "LEFT JOIN regions r ON faa.region_id = r.id" : ""}
      ${with_edition ? "LEFT JOIN competition_editions ce ON faa.edition_id = ce.id" : ""}
      ${whereClause}
      ORDER BY ${SORTS[sort ?? ""] ?? "faa.year DESC, faa.created_at DESC"}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const data = await query<any>(dataSql, [...params, validatedLimit, offset]);

    return {
      data,
      pagination: {
        page: validatedPage,
        limit: validatedLimit,
        total,
        totalPages,
      },
    };
  } catch (error) {
    console.error("Error in getArchiveFighterAchievements:", error);
    throw new Error("Erreur lors de la récupération des archives de palmarès");
  }
}

export async function getArchiveFighterAchievement(
  id: number,
  options: {
    with_fighter?: boolean;
    with_edition?: boolean;
    with_region?: boolean;
  } = {}
) {
  try {
    const { with_fighter = false, with_edition = false, with_region = false } = options;
    const selectFields = ["faa.*"];

    // Add related entities if requested
    if (with_fighter) {
      selectFields.push(`
        JSON_BUILD_OBJECT(
          'id', f.id,
          'first_name', f.first_name,
          'last_name', f.last_name,
          'nickname', f.nickname,
          'profile_image', f.profile_image
        ) as fighter
      `);
    }

    if (with_region) {
      selectFields.push(`
        JSON_BUILD_OBJECT(
          'id', r.id,
          'name', r.name,
          'code', r.code,
          'color', r.color,
          'flag_image', r.flag_image,
          'stadium_name', r.stadium_name
        ) as region
      `);
    }

    if (with_edition) {
      selectFields.push(`
        JSON_BUILD_OBJECT(
          'id', ce.id,
          'competition_id', ce.competition_id,
          'edition_number', ce.edition_number,
          'year', ce.year,
          'theme', ce.theme,
          'start_date', ce.start_date,
          'end_date', ce.end_date
        ) as edition
      `);
    }

    // Build joins
    const joins: string[] = [];
    if (with_fighter) joins.push("LEFT JOIN fighters f ON faa.fighter_id = f.id");
    if (with_region) joins.push("LEFT JOIN regions r ON faa.region_id = r.id");
    if (with_edition) joins.push("LEFT JOIN competition_editions ce ON faa.edition_id = ce.id");

    const sql = `
      SELECT ${selectFields.join(", ")}
      FROM fighter_achievements faa
      ${joins.join("\n      ")}
      WHERE faa.id = $1
    `;

    const result = await queryOne<any>(sql, [id]);

    if (!result) {
      throw new Error("Palmarès introuvable");
    }

    return result;
  } catch (error) {
    console.error("Error in getArchiveFighterAchievement:", error);
    throw error;
  }
}



/** Un palmarès attribué depuis un combat peut ne pas avoir de région. */
const achievementInput = fighterAchievementSchema.extend({
  region_id: fighterAchievementSchema.shape.region_id.nullish(),
});

type AchievementInput = Omit<FighterAchievementInput, "region_id"> & { region_id?: number | null };

/** Colonnes modifiables, dans l'ordre des paramètres SQL. */
function toColumns(input: AchievementInput) {
  const data = achievementInput.parse(input);
  return [
    data.fighter_id,
    data.region_id ?? null,
    data.title,
    data.edition_id,
    data.year,
    data.position,
    data.type,
    data.description || null,
    data.medal_image || null,
  ];
}

export async function createArchiveFighterAchievement(input: AchievementInput) {
  await requireStaff(); // accès contrôlé côté serveur
  const created = await queryOne<{ id: number }>(
    `INSERT INTO fighter_achievements
       (fighter_id, region_id, title, edition_id, year, position, type, description, medal_image)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id`,
    toColumns(input),
  );

  revalidatePath("/ad/achievements");
  return { success: true, id: created!.id, message: "Palmarès créé avec succès" };
}

/** Modifie la ligne en place : son identifiant, son combat et sa visibilité ne changent pas. */
export async function updateArchiveFighterAchievement(id: number, input: AchievementInput) {
  await requireStaff(); // accès contrôlé côté serveur
  const updated = await queryOne<{ id: number }>(
    `UPDATE fighter_achievements
     SET fighter_id = $1, region_id = $2, title = $3, edition_id = $4, year = $5,
         position = $6, type = $7, description = $8, medal_image = $9
     WHERE id = $10
     RETURNING id`,
    [...toColumns(input), id],
  );
  if (!updated) throw new Error("Palmarès introuvable");

  revalidatePath("/ad/achievements");
  return { success: true, id, message: "Palmarès modifié avec succès" };
}

export async function deleteArchiveFighterAchievement(id: number) {
  await requireStaff(); // accès contrôlé côté serveur
  const deleted = await queryOne<{ id: number }>(
    "DELETE FROM fighter_achievements WHERE id = $1 RETURNING id",
    [id],
  );
  if (!deleted) throw new Error("Palmarès introuvable");

  revalidatePath("/ad/achievements");
  return { success: true, message: "Palmarès supprimé avec succès" };
}

export interface AchievementStats {
  total: number;
  first: number;
  second: number;
  third: number;
  hidden: number;
  by_day: { date: string; count: number }[];
  by_position: { position: string; count: number }[];
  by_year: { year: number; count: number }[];
}

/** Compteurs des écrans « Palmarès », calculés en un seul aller-retour. */
export async function getArchiveFighterAchievementsStats(): Promise<AchievementStats> {
  await requireStaff();
  const row = await queryOne<AchievementStats>(`
    SELECT
      COUNT(*)::int AS total,
      (COUNT(*) FILTER (WHERE position = '1st'))::int AS first,
      (COUNT(*) FILTER (WHERE position = '2nd'))::int AS second,
      (COUNT(*) FILTER (WHERE position = '3rd'))::int AS third,
      (COUNT(*) FILTER (WHERE NOT is_active))::int AS hidden,
      (SELECT COALESCE(JSON_AGG(d), '[]'::json) FROM (
        SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS date, COUNT(*)::int AS count
        FROM fighter_achievements GROUP BY 1 ORDER BY 1 DESC LIMIT 5) d) AS by_day,
      (SELECT COALESCE(JSON_AGG(p), '[]'::json) FROM (
        SELECT position, COUNT(*)::int AS count
        FROM fighter_achievements GROUP BY 1 ORDER BY 2 DESC) p) AS by_position,
      (SELECT COALESCE(JSON_AGG(y), '[]'::json) FROM (
        SELECT year, COUNT(*)::int AS count
        FROM fighter_achievements GROUP BY 1 ORDER BY 1 DESC) y) AS by_year
    FROM fighter_achievements
  `);
  return row!;
}
