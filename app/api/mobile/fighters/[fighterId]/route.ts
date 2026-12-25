import { cacheHeaders } from "@/lib/server/public-cache";
import { NextRequest } from 'next/server';
import { getMobileFighterById } from '@/actions/mobile/fighters';
import { publicHandler, ApiContext } from '@/lib/server/api-handler';
import { getUserIdFromAuthId } from '@/actions/users';

export const GET = publicHandler(async (request: NextRequest, context: ApiContext) => {
  const { fighterId } = await context.params!;
  const id = parseInt(fighterId);
  const searchParams = request.nextUrl.searchParams;
  const authId = searchParams.get("authId");

  // Récupérer l'userId interne à partir de l'auth_id
  const userId = authId ? await getUserIdFromAuthId(authId) : undefined;

  if (isNaN(id) || id <= 0) {
    return Response.json({
      success: false,
      error: {
        code: 400,
        message: 'Le paramètre fighter_id est requis et doit être un nombre valide',
        timestamp: new Date().toISOString()
      }
    }, { status: 400 });
  }

  const result = await getMobileFighterById(id, userId);

  if (!result.success) {
    return Response.json(result, {
      status: (result as any).error?.code || 500
    });
  }

  return Response.json(result, { headers: cacheHeaders(request, "standard") });
}, { allowedMethods: ['GET'] });