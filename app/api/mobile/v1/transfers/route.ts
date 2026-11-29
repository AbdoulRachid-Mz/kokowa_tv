// /api/mobile/v1/transfers
// Transferts de lutteurs.
import { z } from "zod";
import { mobileRoute, zId, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ query }) => mobile.transfers(query), {
  query: zPagination.extend({
    fighterId: zId.optional(),
    regionId: zId.optional(),
    status: z.enum(["pending", "approved", "rejected", "completed"]).optional(),
    search: z.string().trim().min(1).max(80).optional(),
  }),
});
