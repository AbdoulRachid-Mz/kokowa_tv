// /api/mobile/v1/sub-groups/[subGroupId]/matches
// Tableau d'un sous-groupe : en-tête, combat en cours, combats.
import { z } from "zod";
import { mobileRoute, zId, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(
  async ({ params, query }) => mobile.subGroupBoard(params.subGroupId, query.page, query.limit),
  { params: z.object({ subGroupId: zId }), query: zPagination },
);
