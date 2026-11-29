// /api/mobile/v1/messages
// Messages d'un contenu (lecture publique, publication connectée).
import { z } from "zod";
import { mobileRoute, readJsonBody, zId, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

const EntityType = z.enum(["article", "fighter", "match", "competition"]);

export const GET = mobileRoute(async ({ query }) => mobile.messages(query), {
  query: zPagination.extend({ entityType: EntityType, entityId: zId }),
});

const NewMessage = z.object({
  entityType: EntityType,
  entityId: zId,
  content: z.string().trim().min(1).max(2000),
  parentMessageId: zId.optional(),
});

export const POST = mobileRoute(
  async ({ request, user }) => mobile.postMessage(user!.uid, await readJsonBody(request, NewMessage)),
  { auth: true, methods: ["POST"], rateLimit: { windowMs: 60_000, max: 10 } },
);
