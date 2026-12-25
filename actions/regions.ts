// @/actions/regions.ts

'use server';
import { requireStaff } from "@/lib/server/action-guard";
import { removeEntity } from "@/lib/server/entity-deletion";

import { query, queryOne } from '@/lib/db/neon-client';
import { regionSchema } from '@/validation/schemas';
import { revalidatePath, cacheTag, revalidateTag, cacheLife } from 'next/cache';
import { Region, RegionFilters, PaginatedResponse } from '@/types';

export async function getRegions(
  filters: RegionFilters = {}
): Promise<PaginatedResponse<Region>> {
  // "use cache";
  // // cacheTag("regions");
  // cacheLife({
  //   stale: 3600, // 1 hour until considered stale
  //   revalidate: 7200, // 2 hours until revalidated
  //   expire: 86400, // 1 day until expired
  // })

  try {
    const {
      search = '',
      page = 1,
      limit = 20,
      code,
      with_fighters,
      with_coach,
      with_competitions,
      fighter_count_min,
      fighter_count_max,
      not_in_edition,
    } = filters;

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    const selectFields: string[] = ['r.id', 'r.name', 'r.code', 'r.flag_image', 'r.total_fighters', 'r.total_champions', 'r.color', 'r.stadium_name'];

    // SEARCH
    if (search) {
      whereClause += ` AND (r.name ILIKE $${params.length + 1} OR r.code ILIKE $${params.length + 1})`;
      params.push(`%${search}%`);
    }

    // CODE
    if (code) {
      whereClause += ` AND r.code = $${params.length + 1}`;
      params.push(code);
    }

    // FIGHTER COUNT FILTERS
    if (fighter_count_min !== undefined) {
      whereClause += ` AND r.total_fighters >= $${params.length + 1}`;
      params.push(fighter_count_min);
    }

    if (fighter_count_max !== undefined) {
      whereClause += ` AND r.total_fighters <= $${params.length + 1}`;
      params.push(fighter_count_max);
    }

    if (not_in_edition !== undefined) {
      whereClause += ` AND r.id NOT IN (SELECT region_id FROM edition_regions WHERE edition_id = $${params.length + 1})`;
      params.push(not_in_edition);
    }

    // COACH
    if (with_coach) {
      selectFields.push(`
        (SELECT JSON_BUILD_OBJECT(
          'id', c.id,
          'first_name', c.first_name,
          'last_name', c.last_name,
          'profile_image', c.profile_image
        )
        FROM coaches c
        WHERE c.region_id = r.id AND c.is_active = true
        LIMIT 1) as coach
      `);
    }

    // FIGHTERS
    if (with_fighters) {
      selectFields.push(`
        (SELECT JSON_AGG(sub)
        FROM (
          SELECT
            f.id,
            f.first_name,
            f.last_name,
            f.profile_image
          FROM fighters f
          WHERE f.region_id = r.id AND f.is_active = true
          ORDER BY f.ranking ASC
          LIMIT 5
        ) sub) as fighters
      `);
    }

    // COMPETITIONS
    if (with_competitions) {
      selectFields.push(`
        (SELECT JSON_AGG(sub)
        FROM (
          SELECT
            c.id,
            c.name,
            c.status,
            c.featured_image
          FROM competitions c
          WHERE c.region_id = r.id
          ORDER BY c.created_at DESC
          LIMIT 5
        ) sub) as competitions
      `);
    }

    // COUNT
    const countSql = `
      SELECT COUNT(*) as total
      FROM regions r
      ${whereClause}
    `;

    const countResult = await query<{ total: string }>(countSql, params);
    const total = parseInt(countResult[0]?.total ?? '0');

    // PAGINATION FIX
    const validatedPage = Math.max(1, page);

    // 🔥 IMPORTANT FIX (comme fighters)
    const validatedLimit = limit <= 0 ? total : Math.max(1, limit);

    const offset = (validatedPage - 1) * validatedLimit;
    const totalPages = validatedLimit > 0 ? Math.ceil(total / validatedLimit) : 1;

    // QUERY
    const dataSql = `
      SELECT ${selectFields.join(', ')}
      FROM regions r
      ${whereClause}
      ORDER BY r.total_fighters DESC, r.name ASC
      ${limit <= 0 ? '' : `LIMIT $${params.length + 1} OFFSET $${params.length + 2}`}
    `;

    const data = await query<Region>(
      dataSql,
      limit <= 0 ? params : [...params, validatedLimit, offset]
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
    console.error('Error in getRegions:', error);
    throw new Error('Erreur lors de la récupération des régions');
  }
}

export async function getRegionById(id: number, options: { with_relations?: boolean } = {}) {
  // "use cache";
  // // cacheTag("regions", `region:${id}`);
  // cacheLife({
  //   stale: 3600, // 1 hour until considered stale
  //   revalidate: 7200, // 2 hours until revalidated
  //   expire: 86400, // 1 day until expired
  // })

  try {
    const { with_relations = true } = options;
    
    let sql = 'SELECT * FROM regions WHERE id = $1';
    const params: any[] = [id];

    if (with_relations) {
      sql = `
        SELECT 
          r.*,
          (SELECT COUNT(*) FROM fighters f WHERE f.region_id = r.id AND f.is_active = true) as fighter_count,
          (SELECT COUNT(*) FROM fighters f WHERE f.region_id = r.id AND f.is_champion = true) as champion_count,
          (SELECT JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', f.id,
              'first_name', f.first_name,
              'last_name', f.last_name,
              'nickname', f.nickname,
              'ranking', f.ranking,
              'is_champion', f.is_champion,
              'profile_image', f.profile_image
            ) ORDER BY f.ranking ASC
          ) FROM fighters f WHERE f.region_id = r.id AND f.is_active = true) as fighters,
          (SELECT JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', c.id,
              'name', c.name,
              'status', c.status
            ) ORDER BY c.created_at DESC
          ) FROM competitions c WHERE c.region_id = r.id LIMIT 10) as competitions
        FROM regions r
        WHERE r.id = $1
      `;
    }

    const result = await queryOne<Region & { 
      fighter_count?: string; 
      champion_count?: string;
      fighters?: any[];
      competitions?: any[];
    }>(sql, params);
    
    if (!result) {
      throw new Error('Région non trouvée');
    }
    
    return result;
  } catch (error) {
    console.error('Error in getRegionById:', error);
    throw error;
  }
}

/** Champs présents dans le formulaire ; un champ absent n'est pas une valeur vide. */
function regionFields(formData: FormData) {
  const fields: Record<string, FormDataEntryValue> = {};
  for (const key of Object.keys(regionSchema.shape)) {
    const value = formData.get(key);
    if (value !== null) fields[key] = value;
  }
  // Le schéma refuse une couleur vide
  if (fields.color === "") delete fields.color;
  return fields;
}

export async function createRegion(formData: FormData) {
  await requireStaff(); // accès contrôlé côté serveur
  try {
    const region = regionSchema.parse(regionFields(formData));

    const sql = `
      INSERT INTO regions (name, code, description, flag_image, color, stadium_name, stadium_image)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `;
    
    const result = await query<{ id: number }>(sql, [
      region.name,
      region.code,
      region.description || null,
      region.flag_image || null,
      region.color || null,
      region.stadium_name || null,
      region.stadium_image || null,
    ]);

    revalidatePath('/regions');
    revalidatePath('/ad/regions');
    revalidateTag("regions", {});
    
    return { 
      success: true, 
      id: result[0].id,
      message: 'Région créée avec succès'
    };
  } catch (error) {
    console.error('Error in createRegion:', error);
    if (error instanceof Error) {
      throw new Error(`Erreur lors de la création de la région: ${error.message}`);
    }
    throw new Error('Erreur lors de la création de la région');
  }
}

export async function updateRegion(id: number, formData: FormData) {
  await requireStaff(); // accès contrôlé côté serveur
  try {
    const existing = await getRegionById(id, { with_relations: false });
    if (!existing) {
      throw new Error(`Région non trouvée: ${id}`);
    }

    // Seuls les champs envoyés changent : la modification rapide n'efface ni drapeau ni stade.
    // Les noms de colonnes viennent du schéma, jamais du formulaire.
    const changes = Object.entries(regionSchema.partial().parse(regionFields(formData)));
    if (changes.length === 0) throw new Error("Aucune donnée requise reçue");

    await query(
      `UPDATE regions SET ${changes.map(([column], i) => `${column} = $${i + 1}`).join(", ")} WHERE id = $${changes.length + 1}`,
      [...changes.map(([, value]) => value || null), id],
    );

    revalidatePath('/ad/regions');
    revalidatePath(`/ad/regions/${id}`);
    
    revalidateTag("regions", {});
    revalidateTag(`region:${id}`, {});

    return { 
      success: true, 
      message: 'Région modifiée avec succès' 
    };
  } catch (error) {
    console.error('Error in updateRegion:', error);
    if (error instanceof Error) {
      throw new Error(`Erreur lors de la modification de la région: ${error.message}`);
    }
    throw error;
  }
}

export async function deleteRegion(id: number) {
  await requireStaff(); // accès contrôlé côté serveur
  return removeEntity("region", id);
}

export async function getRegionsStats() {
  // "use cache";
  // // cacheTag("regions");
  // cacheLife({
  //   stale: 3600, // 1 hour until considered stale
  //   revalidate: 7200, // 2 hours until revalidated
  //   expire: 86400, // 1 day until expired
  // })

  try {
    const sql = `
      SELECT 
        COUNT(*) as total_regions,
        SUM(total_fighters) as total_fighters,
        SUM(total_champions) as total_champions,
        AVG(total_fighters) as avg_fighters_per_region
      FROM regions
    `;
    
    const result = await queryOne<{
      total_regions: string;
      total_fighters: string;
      total_champions: string;
      avg_fighters_per_region: string;
    }>(sql);
    
    return {
      total_regions: parseInt(result?.total_regions ?? '0'),
      total_fighters: parseInt(result?.total_fighters ?? '0'),
      total_champions: parseInt(result?.total_champions ?? '0'),
      avg_fighters_per_region: parseFloat(result?.avg_fighters_per_region ?? '0')
    };
  } catch (error) {
    console.error('Error in getRegionsStats:', error);
    return {
      total_regions: 0,
      total_fighters: 0,
      total_champions: 0,
      avg_fighters_per_region: 0
    };
  }
}

export async function getRegionsForSelect() {
  // "use cache";
  // // cacheTag("regions");
  // cacheLife({
  //   stale: 3600, // 1 hour until considered stale
  //   revalidate: 7200, // 2 hours until revalidated
  //   expire: 86400, // 1 day until expired
  // })

  try {
    const sql = `
      SELECT id, name, code, total_fighters
      FROM regions 
      ORDER BY name ASC
    `;
    
    return await query<{ id: number; name: string; code: string; total_fighters: number }>(sql);
  } catch (error) {
    console.error('Error in getRegionsForSelect:', error);
    return [];
  }
}