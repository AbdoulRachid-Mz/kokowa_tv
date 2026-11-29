// /api/mobile/v1/regions/[regionId]
// Fiche d'une région (personnalisée si l'utilisateur est connecté).
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params, user }) => mobile.region(params.regionId, user?.uid), {
  auth: "optional",
  params: z.object({ regionId: zId }),
});
