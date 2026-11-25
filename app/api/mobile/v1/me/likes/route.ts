// /api/mobile/v1/me/likes
// « J'aime » de l'utilisateur connecté (liste et bascule).
import { z } from "zod";
import { mobileRoute, readJsonBody, zId, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ query, user }) => mobile.myInteractions(user!.uid, query), {
  auth: true,
  query: zPagination.extend({ entityType: z.enum(["article", "fighter", "region", "match", "competition"]).optional() }),
});

const Like = z.object({
  entityType: z.enum(["article", "fighter", "region", "match", "competition"]),
  entityId: zId,
});

export const POST = mobileRoute(
  async ({ request, user }) => mobile.toggleLike(user!.uid, await readJsonBody(request, Like)),
  { auth: true, methods: ["POST"], rateLimit: { windowMs: 60_000, max: 30 } },
);
