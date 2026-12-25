import { cacheHeaders } from "@/lib/server/public-cache";
import { NextRequest } from 'next/server';
import { getMobileEditionById } from '@/actions/mobile/editions';
import { publicHandler, ApiContext } from '@/lib/server/api-handler';

export const GET = publicHandler(async (request: NextRequest, context: ApiContext) => {
  const { editionId } = await context.params!;
  const id = parseInt(editionId);

  if (isNaN(id) || id <= 0) {
    return Response.json({
      success: false,
      error: {
        code: 400,
        message: 'ID d\'édition invalide',
        timestamp: new Date().toISOString()
      }
    }, { status: 400 });
  }

  const result = await getMobileEditionById(id);
  
  if (!result.success) {
    return Response.json(result, { 
      status: (result as any).error?.code || 500
    });
  }

  // Combat en cours sur l'accueil : 5 s de cache au plus, pour rester à jour sans surcharger la base.
  const live = Boolean(result.data?.edition.liveMatch);
  return Response.json(result, { headers: cacheHeaders(request, live ? "liveSummary" : "standard") });
}, { allowedMethods: ['GET'] });