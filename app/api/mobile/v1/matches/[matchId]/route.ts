// /api/mobile/v1/matches/[matchId]
// Détail d'un combat.
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params }) => mobile.match(params.matchId), {
  params: z.object({ matchId: zId }),
});
