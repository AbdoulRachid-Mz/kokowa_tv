// /api/mobile/v1/fighters/[fighterId]/matches
// Combats d'un lutteur.
import { z } from "zod";
import { mobileRoute, zId, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params, query }) => mobile.fighterMatches(params.fighterId, query), {
  params: z.object({ fighterId: zId }),
  query: zPagination.extend({ editionId: zId.optional(), allEditions: z.enum(["true", "false"]).transform((v) => v === "true").optional() }),
});
