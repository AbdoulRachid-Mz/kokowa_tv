// /api/mobile/v1/referees
// Arbitres actifs.
import { z } from "zod";
import { mobileRoute, zId, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ query }) => mobile.referees(query), {
  query: zPagination.extend({
    regionId: zId.optional(),
    search: z.string().trim().min(1).max(80).optional(),
    sortBy: z.enum(["experience", "matches", "name"]).optional(),
  }),
});
