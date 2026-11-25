// /api/mobile/v1/fighters/[fighterId]
// Fiche d'un lutteur (personnalisée si l'utilisateur est connecté).
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params, user }) => mobile.fighter(params.fighterId, user?.uid), {
  auth: "optional",
  params: z.object({ fighterId: zId }),
});
