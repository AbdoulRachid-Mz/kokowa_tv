// app/api/mobile/matches/[matchId]/route.ts
import { cacheHeaders } from "@/lib/server/public-cache";
import { createCoalescer } from "@/lib/server/coalesce";
import { NextRequest } from 'next/server';
import { getMobileMatchById, getMobileMatchState } from '@/actions/mobile/matches';
import { publicHandler, ApiContext } from '@/lib/server/api-handler';

// Au lancement d'un combat, toutes les apps ouvertes le demandent en même temps
const matches = createCoalescer<Awaited<ReturnType<typeof getMobileMatchById>>>(3000, (r) => r.success);

export const GET = publicHandler(async (request: NextRequest, context: ApiContext) => {
  const { matchId } = await context.params!;
  const id = parseInt(matchId);

  if (isNaN(id) || id <= 0) {
    return Response.json({
      success: false,
      error: {
        code: 400,
        message: 'Le paramètre match_id est requis et doit être un nombre valide',
        timestamp: new Date().toISOString(),
      },
    }, { status: 400 });
  }

  // Clé = état du combat : à la fin, personne ne reçoit une réponse « en direct ».
  const state = await getMobileMatchState(id);
  const result = await matches.get(`${id}:${state}`, () => getMobileMatchById(id));

  if (!result.success) {
    return Response.json(result, {
      status: (result as any).error?.code || 500,
    });
  }

  const finished = result.data?.match?.status === "completed";
  return Response.json(result, { headers: cacheHeaders(request, finished ? "finished" : "live") });
}, { allowedMethods: ['GET'] });