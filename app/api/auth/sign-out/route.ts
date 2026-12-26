import { NextRequest } from 'next/server';
import { apiHandler, ApiContext } from '@/lib/server/api-handler';
import { clearSessionCookie } from '@/lib/session';

export const POST = (request: NextRequest, context: ApiContext) =>
  apiHandler(
    request,
    context,
    async () => {
      await clearSessionCookie();

      return Response.json({ success: true });
    },
    {
      requireAuth: false,
      // Appelé par le site, qui n'envoie pas X-App-Id : sans cela le cookie restait en place
      skipAppIdValidation: true,
      allowedMethods: ['POST'],
      rateLimit: { windowMs: 60000, max: 10 },
    }
  );