// /api/mobile/v1/editions/[editionId]/standings
// Classement d'une édition : régions et lutteurs.
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params }) => mobile.editionStandings(params.editionId), {
  params: z.object({ editionId: zId }),
});
