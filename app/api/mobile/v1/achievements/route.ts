// /api/mobile/v1/achievements
// Palmarès (par édition, année, type).
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ query }) => mobile.achievements(query), {
  query: z.object({
    editionId: zId.optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    entityType: z.enum(["fighter", "region", "others", "all"]).optional(),
    type: z.string().max(40).optional(),
    position: z.string().max(40).optional(),
    limit: z.coerce.number().int().min(1).max(500).optional(),
  }),
});
