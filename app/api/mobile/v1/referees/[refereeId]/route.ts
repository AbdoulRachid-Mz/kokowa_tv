// /api/mobile/v1/referees/[refereeId]
// Fiche d'un arbitre.
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params }) => mobile.referee(params.refereeId), {
  params: z.object({ refereeId: zId }),
});
