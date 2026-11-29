import { NextRequest } from 'next/server';

import { getMobileCompetitions } from '@/actions/mobile/competitions';
import { publicHandler } from '@/lib/server/api-handler';

export const GET = publicHandler(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  
  // Récupérer le paramètre with_editions
  const withEditions = searchParams.get('with_editions') !== 'false';

  const result = await getMobileCompetitions(withEditions);
  
  if (!result.success) {
    return Response.json(result, { 
      status: (result as any).error?.code || 500
    });
  }

  return Response.json(result);
}, { allowedMethods: ['GET'], cacheControl: 'public, s-maxage=60, stale-while-revalidate=300' });