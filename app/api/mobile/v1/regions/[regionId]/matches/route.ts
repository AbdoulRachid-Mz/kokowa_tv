// /api/mobile/v1/regions/[regionId]/matches
// Combats d'une région.
import { z } from "zod";
import { mobileRoute, zId, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params, query }) => mobile.regionMatches(params.regionId, query), {
  params: z.object({ regionId: zId }),
  query: zPagination.extend({ editionId: zId.optional(), allEditions: z.enum(["true", "false"]).transform((v) => v === "true").optional() }),
});
