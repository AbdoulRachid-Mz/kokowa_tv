// @/actions/phases.ts - VERSION CORRIGÉE POUR NOUVELLE STRUCTURE
'use server';
import { requireStaff } from "@/lib/server/action-guard";

import { query, queryOne } from '@/lib/db/neon-client';
import { phaseSchema } from '@/validation/schemas';
import { revalidatePath, cacheTag, revalidateTag, cacheLife } from 'next/cache';
import { Phase, PaginatedResponse, PhaseFilters } from '@/types';


export async function getPhases(
  filters: PhaseFilters = {}
): Promise<PaginatedResponse<Phase>> {
  // "use cache";
  // // cacheTag("phases");
  // cacheLife({
  //   stale: 3600, // 1 hour until considered stale
  //   revalidate: 7200, // 2 hours until revalidated
  //   expire: 86400, // 1 day until expired
  // })  

  try {
    const {
      edition_id,
      search = '',
      page = 1,
      limit = 20,
      phase_type,
      is_active,
      with_edition,
      with_groups,
      with_subGroups,
      with_matches
    } = filters;

    const baseParams: any[] = [];
    let whereClause = 'WHERE 1=1';
    let joinClause = '';
    const selectFields: string[] = ['p.*'];

    // --- FILTRES DE BASE ---
    if (edition_id) {
      baseParams.push(edition_id);
      whereClause += ` AND p.edition_id = $${baseParams.length}`;
    }

    if (search) {
      baseParams.push(`%${search}%`, `%${search}%`);
      whereClause += ` AND (p.name ILIKE $${baseParams.length - 1} OR p.description ILIKE $${baseParams.length})`;
    }
    if (typeof is_active === 'boolean') {
      baseParams.push(is_active);
      whereClause += ` AND p.is_active = $${baseParams.length}`;
    }

    if (phase_type) {
      baseParams.push(phase_type);
      whereClause += ` AND p.phase_type = $${baseParams.length}`;
    }

    // --- JOINTURES ET RELATIONS ---
    if (with_edition) {
      joinClause += `
        LEFT JOIN competition_editions ce ON p.edition_id = ce.id
        LEFT JOIN competitions c ON ce.competition_id = c.id
      `;
      selectFields.push(`
        JSON_BUILD_OBJECT(
          'id', ce.id,
          'edition_number', ce.edition_number,
          'year', ce.year,
          'start_date', ce.start_date,
          'end_date', ce.end_date,
          'competition', JSON_BUILD_OBJECT(
            'id', c.id,
            'name', c.name,
            'slug', c.slug
          )
        ) as edition
      `);
    }

    // --- PARAMÈTRES POUR LA REQUÊTE DATA ---
    const dataParams = [...baseParams];

    // --- GROUPES, SOUS-GROUPES ET MATCHES ---
    if (with_groups) {
      // Ajouter les flags aux paramètres data seulement
      const isActiveFlag = typeof is_active === 'boolean' ? is_active : null;
      const subGroupsFlag = with_subGroups === true;
      const matchesFlag = with_matches === true;
      
      dataParams.push(isActiveFlag, subGroupsFlag, matchesFlag);
      
      // Calculer les index (ils seront à la fin du tableau dataParams)
      const isActiveIdx = dataParams.length - 2;
      const subGroupsIdx = dataParams.length - 1;
      const matchesIdx = dataParams.length;

      selectFields.push(`
        COALESCE(
          (SELECT JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', pg.id,
              'name', pg.name,
              'group_order', pg.group_order,
              'description', pg.description,
              'is_completed', pg.is_completed,
              'is_active', pg.is_active,
              'sub_groups_count', (
                SELECT COUNT(*) FROM sub_groups sg 
                WHERE sg.group_id = pg.id
                  AND ($${isActiveIdx}::boolean IS NULL OR sg.is_active = $${isActiveIdx}::boolean)
              ),
              'sub_groups', (
                CASE 
                  WHEN $${subGroupsIdx}::boolean THEN (
                    SELECT COALESCE(
                      JSON_AGG(
                        JSON_BUILD_OBJECT(
                          'id', sg.id,
                          'name', sg.name,
                          'video_url', sg.video_url, -- NOUVEAU
                          'sub_group_order', sg.sub_group_order,
                          'description', sg.description,
                          'region1_id', sg.region1_id,
                          'region2_id', sg.region2_id,
                          'belt_region1', sg.belt_region1,
                          'belt_region2', sg.belt_region2,
                          'main_referee_id', sg.main_referee_id,
                          'is_completed', sg.is_completed,
                          'is_active', sg.is_active,
                          'matches', (
                            CASE 
                              WHEN $${matchesIdx}::boolean THEN (
                                SELECT COALESCE(
                                  JSON_AGG(
                                    JSON_BUILD_OBJECT(
                                      'id', m.id,
                                      'match_number', m.match_number,
                                      'match_date', m.match_date,
                                      'start_time', m.start_time,
                                      'end_time', m.end_time,
                                      'fighter1_id', m.fighter1_id,
                                      'fighter2_id', m.fighter2_id,
                                      'winner_fighter_id', m.winner_fighter_id,
                                      'loser_fighter_id', m.loser_fighter_id,
                                      'match_result', m.match_result,
                                      'total_duration', m.total_duration,
                                      'break_count', m.break_count,
                                      'status', m.status,
                                      'audience_count', m.audience_count,
                                      'video_url', m.video_url,
                                      'live_stream_url', m.live_stream_url,
                                      'notes', m.notes
                                    ) ORDER BY m.match_number
                                  ),
                                  '[]'::json
                                )
                                FROM matches m
                                WHERE m.sub_group_id = sg.id
                                  AND ($${isActiveIdx}::boolean IS NULL OR m.is_active = $${isActiveIdx}::boolean)
                              )
                              ELSE '[]'::json
                            END
                          )
                        ) ORDER BY sg.sub_group_order
                      ),
                      '[]'::json
                    )
                    FROM sub_groups sg
                    WHERE sg.group_id = pg.id
                      AND ($${isActiveIdx}::boolean IS NULL OR sg.is_active = $${isActiveIdx}::boolean)
                  )
                  ELSE '[]'::json
                END
              )
            ) ORDER BY pg.group_order
          ) FROM phase_groups pg 
          WHERE pg.phase_id = p.id 
            AND ($${isActiveIdx}::boolean IS NULL OR pg.is_active = $${isActiveIdx}::boolean)
          ),
          '[]'::json
        ) as groups
      `);
    }

    // --- TOTAL COUNT (utilise seulement baseParams) ---
    const countSql = `
      SELECT COUNT(*) as total
      FROM phases p
      ${joinClause}
      ${whereClause}
    `;
    const countResult = await query<{ total: string }>(countSql, baseParams);
    const total = parseInt(countResult[0]?.total ?? '0');

    // --- PAGINATION ---
    const validatedPage = Math.max(1, page);
    const validatedLimit = Math.max(1, Math.min(100, limit));
    const offset = (validatedPage - 1) * validatedLimit;
    const totalPages = Math.ceil(total / validatedLimit);

    // Ajouter pagination aux paramètres data
    dataParams.push(validatedLimit, offset);
    
    const dataSql = `
      SELECT ${selectFields.join(', ')}
      FROM phases p
      ${joinClause}
      ${whereClause}
      ORDER BY p.phase_order ASC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
    `;

    const data = await query<Phase>(dataSql, dataParams);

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
    console.error('Error in getPhases:', error);
    throw new Error('Erreur lors de la récupération des phases');
  }
}

export async function getPhaseById(id: number, options: { 
  with_relations?: boolean,
  is_active?: boolean,
  with_stats?: boolean
} = {}) {
  // "use cache";
  // // cacheTag("phases", `phase:${id}`);
  // cacheLife({
  //   stale: 3600, // 1 hour until considered stale
  //   revalidate: 7200, // 2 hours until revalidated
  //   expire: 86400, // 1 day until expired
  // })  

  try {
    const { 
      with_relations = false, 
      is_active,
      with_stats = true 
    } = options;
    
    const params: any[] = [id];
    let whereClause = 'WHERE p.id = $1';
    
    // Ajouter le filtre is_active si spécifié
    if (typeof is_active === 'boolean') {
      params.push(is_active);
      whereClause += ` AND p.is_active = $${params.length}`;
    }

    // Construire les champs de statistiques (compteurs)
    const statsFields = with_stats ? [
      `(SELECT COUNT(*) FROM phase_groups WHERE phase_id = p.id) as groups_count`,
      `(SELECT COUNT(*) FROM phase_groups WHERE phase_id = p.id AND is_completed = true) as groups_completed_count`,
      `(SELECT COUNT(*) FROM sub_groups sg JOIN phase_groups pg ON sg.group_id = pg.id WHERE pg.phase_id = p.id) as sub_groups_count`,
      `(SELECT COUNT(*) FROM matches m JOIN sub_groups sg ON m.sub_group_id = sg.id JOIN phase_groups pg ON sg.group_id = pg.id WHERE pg.phase_id = p.id) as matches_count`
    ] : [];

    if (!with_relations) {
      const sql = `
        SELECT 
          p.*,
          ${statsFields.length > 0 ? statsFields.join(", ") + "," : ""}
          JSON_BUILD_OBJECT(
            'id', ce.id,
            'edition_number', ce.edition_number,
            'year', ce.year,
            'competition', JSON_BUILD_OBJECT(
              'id', c.id,
              'name', c.name
            )
          ) as edition
        FROM phases p
        LEFT JOIN competition_editions ce ON p.edition_id = ce.id
        LEFT JOIN competitions c ON ce.competition_id = c.id
        ${whereClause}
      `;
      const result = await queryOne<any>(sql, params);
      if (!result) throw new Error('Phase non trouvée');
      return result;
    }

    // Version avec relations
    const isActiveFlag = typeof is_active === 'boolean' ? is_active : true;
    const sql = `
      SELECT 
        p.*,
        ${statsFields.length > 0 ? statsFields.join(", ") + "," : ""}
        JSON_BUILD_OBJECT(
          'id', ce.id,
          'edition_number', ce.edition_number,
          'year', ce.year,
          'start_date', ce.start_date,
          'end_date', ce.end_date,
          'theme', ce.theme,
          'competition', JSON_BUILD_OBJECT(
            'id', c.id,
            'name', c.name,
            'slug', c.slug,
            'description', c.description
          )
        ) as edition,
        COALESCE(
          (SELECT JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', pg.id,
              'name', pg.name,
              'group_order', pg.group_order,
              'description', pg.description,
              'is_completed', pg.is_completed,
              'is_active', pg.is_active,
              'sub_groups_count', (SELECT COUNT(*) FROM sub_groups WHERE group_id = pg.id)
            ) ORDER BY pg.group_order
          ) FROM phase_groups pg 
          WHERE pg.phase_id = p.id 
            AND (${isActiveFlag} IS FALSE OR pg.is_active = true)
          ),
          '[]'::json
        ) as groups
      FROM phases p
      LEFT JOIN competition_editions ce ON p.edition_id = ce.id
      LEFT JOIN competitions c ON ce.competition_id = c.id
      ${whereClause}
    `;

    const result = await queryOne<Phase>(sql, params);
    
    if (!result) {
      throw new Error('Phase non trouvée');
    }
    
    return result;
  } catch (error) {
    console.error('Error in getPhaseById:', error);
    throw error;
  }
}

export async function createPhase(formData: FormData) {
  await requireStaff(); // accès contrôlé côté serveur
  try {
    const rawData = {
      edition_id: formData.get('edition_id'),
      name: formData.get('name'),
      phase_order: formData.get('phase_order'),
      phase_type: formData.get('phase_type'),
      description: formData.get('description'),
      start_date: formData.get('start_date'),
      end_date: formData.get('end_date'),
    };

    const cleanedData = {
      edition_id: Number(rawData.edition_id),
      name: rawData.name as string,
      phase_order: rawData.phase_order ? Number(rawData.phase_order) : undefined,
      phase_type: rawData.phase_type as any,
      description: rawData.description as string || undefined,
      start_date: rawData.start_date as string || undefined,
      end_date: rawData.end_date as string || undefined,
    };

    // Vérifier et ajuster le nom si nécessaire
    let finalName = cleanedData.name;
    let nameCounter = 1;
    
    const existingNameCheck = await query<{ id: number }>(
      `SELECT id FROM phases WHERE name = $1 AND edition_id = $2`,
      [finalName, cleanedData.edition_id]
    );
    
    while (existingNameCheck.length > 0) {
      finalName = `${cleanedData.name} (${nameCounter})`;
      nameCounter++;
      
      const newCheck = await query<{ id: number }>(
        `SELECT id FROM phases WHERE name = $1 AND edition_id = $2`,
        [finalName, cleanedData.edition_id]
      );
      
      if (newCheck.length === 0) {
        break;
      }
    }

    // Déterminer l'ordre de la phase
    let finalOrder = cleanedData.phase_order;
    
    if (finalOrder === undefined || finalOrder === null) {
      // Récupérer le plus grand ordre existant pour cette édition
      const maxOrderResult = await query<{ max_order: number }>(
        `SELECT COALESCE(MAX(phase_order), 0) as max_order 
         FROM phases WHERE edition_id = $1`,
        [cleanedData.edition_id]
      );
      
      finalOrder = maxOrderResult[0]?.max_order + 1 || 1;
    } else {
      // Vérifier si l'ordre existe déjà
      const existingOrderCheck = await query<{ id: number }>(
        `SELECT id FROM phases WHERE phase_order = $1 AND edition_id = $2`,
        [finalOrder, cleanedData.edition_id]
      );
      
      if (existingOrderCheck.length > 0) {
        // Trouver le prochain ordre disponible
        const ordersResult = await query<{ phase_order: number }>(
          `SELECT phase_order FROM phases 
           WHERE edition_id = $1 
           ORDER BY phase_order`,
          [cleanedData.edition_id]
        );
        
        const existingOrders = ordersResult.map(r => r.phase_order);
        let nextOrder = finalOrder;
        
        while (existingOrders.includes(nextOrder)) {
          nextOrder++;
        }
        
        finalOrder = nextOrder;
      }
    }

    const sql = `
      INSERT INTO phases (
        edition_id, name, phase_order, phase_type, description, 
        start_date, end_date, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id
    `;
    
    const result = await query<{ id: number }>(sql, [
      cleanedData.edition_id,
      finalName,
      finalOrder,
      cleanedData.phase_type,
      cleanedData.description || null,
      cleanedData.start_date || null,
      cleanedData.end_date || null,
      true, // is_active par défaut à true
    ]);

    revalidatePath('/ad/editions');
    revalidatePath(`/ad/editions/${cleanedData.edition_id}`);
    revalidatePath('/ad/phases');
    revalidateTag("phases", {});
    revalidateTag("editions", {});
    
    return { 
      success: true, 
      id: result[0].id,
      message: `Phase "${finalName}" créée avec succès (ordre: ${finalOrder})`
    };
  } catch (error) {
    console.error('Error in createPhase:', error);
    throw new Error('Erreur lors de la création de la phase');
  }
}

export async function updatePhase(id: number, formData: FormData) {
  await requireStaff(); // accès contrôlé côté serveur
  try {
    const existing = await getPhaseById(id, { with_relations: false });
    if (!existing) {
      throw new Error('Phase non trouvée');
    }

    const rawData = {
      edition_id: formData.get('edition_id'),
      name: formData.get('name'),
      phase_order: formData.get('phase_order'),
      phase_type: formData.get('phase_type'),
      description: formData.get('description'),
      start_date: formData.get('start_date'),
      end_date: formData.get('end_date'),
      is_active: formData.get('is_active'),
      is_completed: formData.get('is_completed'),
    };

    const cleanedData = {
      edition_id: Number(rawData.edition_id),
      name: rawData.name as string,
      phase_order: Number(rawData.phase_order),
      phase_type: rawData.phase_type as any,
      description: rawData.description as string || undefined,
      start_date: rawData.start_date as string || undefined,
      end_date: rawData.end_date as string || undefined,
      is_active: rawData.is_active === 'true' || rawData.is_active === 'on',
      is_completed: rawData.is_completed === 'true' || rawData.is_completed === 'on',
    };

    const validatedData = phaseSchema.parse(cleanedData);

    const sql = `
      UPDATE phases 
      SET 
        edition_id = $1, 
        name = $2, 
        phase_order = $3, 
        phase_type = $4,
        description = $5, 
        start_date = $6, 
        end_date = $7,
        is_active = $8,
        is_completed = $9,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $10
    `;
    
    await query(sql, [
      validatedData.edition_id,
      validatedData.name,
      validatedData.phase_order,
      validatedData.phase_type,
      validatedData.description || null,
      validatedData.start_date || null,
      validatedData.end_date || null,
      validatedData.is_active,
      validatedData.is_completed,
      id,
    ]);

    revalidatePath('/editions');
    revalidatePath(`/editions/${validatedData.edition_id}`);
    revalidatePath(`/phases/${id}`);
    revalidatePath('/phases');
    revalidateTag("phases", {});
    revalidateTag(`phase:${id}`, {});
    return { 
      success: true, 
      message: 'Phase modifiée avec succès' 
    };
  } catch (error) {
    console.error('Error in updatePhase:', error);
    throw error;
  }
}

export async function deletePhase(id: number) {
  await requireStaff(); // accès contrôlé côté serveur
  try {
    const existing = await getPhaseById(id, { with_relations: false });
    if (!existing) {
      throw new Error('Phase non trouvée');
    }

    // Vérifier les données liées (groupes de phase)
    const relatedGroups = await query(`
      SELECT COUNT(*) as group_count FROM phase_groups WHERE phase_id = $1
    `, [id]);

    const groupCount = parseInt(relatedGroups[0]?.group_count ?? '0');
    if (groupCount > 0) {
      throw new Error(
        `Impossible de supprimer cette phase car elle contient ${groupCount} groupe(s)`
      );
    }

    const sql = 'DELETE FROM phases WHERE id = $1';
    await query(sql, [id]);
    
    revalidatePath('/editions');
    revalidatePath(`/editions/${existing.edition_id}`);
    revalidatePath('/phases');
    revalidateTag("phases", {});
    revalidateTag(`phase:${id}`, {});
    return { 
      success: true, 
      message: 'Phase supprimée avec succès' 
    };
  } catch (error) {
    console.error('Error in deletePhase:', error);
    throw new Error('Erreur lors de la suppression de la phase');
  }
}

export async function togglePhaseStatus(id: number, isActive: boolean) {
  await requireStaff(); // accès contrôlé côté serveur
  try {
    const existing = await getPhaseById(id, { with_relations: false });
    if (!existing) {
      throw new Error('Phase non trouvée');
    }

    const sql = `
      UPDATE phases 
      SET is_active = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `;
    
    await query(sql, [isActive, id]);

    revalidatePath('/editions');
    revalidatePath(`/editions/${existing.edition_id}`);
    revalidatePath('/phases');
    revalidateTag("phases", {});
    revalidateTag(`phase:${id}`, {});
    return { 
      success: true, 
      message: `Phase ${isActive ? 'activée' : 'désactivée'} avec succès` 
    };
  } catch (error) {
    console.error('Error in togglePhaseStatus:', error);
    throw new Error('Erreur lors de la modification du statut de la phase');
  }
}

export async function getPhasesByEdition(editionId: number) {
  // "use cache";
  // // cacheTag("phases");
  // cacheLife({
  //   stale: 3600, // 1 hour until considered stale
  //   revalidate: 7200, // 2 hours until revalidated
  //   expire: 86400, // 1 day until expired
  // })  

  try {
    const sql = `
      SELECT 
        p.*,
        COUNT(pg.id) as groups_count
      FROM phases p
      LEFT JOIN phase_groups pg ON p.id = pg.phase_id
      WHERE p.edition_id = $1
      GROUP BY p.id
      ORDER BY p.phase_order ASC
    `;

    const phases = await query<Phase & { groups_count: number }>(sql, [editionId]);
    return phases;
  } catch (error) {
    console.error('Error in getPhasesByEdition:', error);
    throw new Error('Erreur lors de la récupération des phases de l\'édition');
  }
}

// export async function updatePhaseOrder(phases: { id: number; phase_order: number }[]) {
//   try {
//     // const client = await getClient();
    
//     try {
//       await client.query('BEGIN');

//       for (const phase of phases) {
//         await client.query(
//           'UPDATE phases SET phase_order = $1 WHERE id = $2',
//           [phase.phase_order, phase.id]
//         );
//       }

//       await client.query('COMMIT');
