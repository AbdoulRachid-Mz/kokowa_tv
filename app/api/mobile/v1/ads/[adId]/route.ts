// /api/mobile/v1/ads/[adId]
// Détail d'une publicité.
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params }) => mobile.advertisement(params.adId), {
  params: z.object({ adId: zId }),
});
