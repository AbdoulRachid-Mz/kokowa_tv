// /api/mobile/v1/editions/[editionId]
// Détail d'une édition : phases, groupes, combat et direct en cours.
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params }) => mobile.edition(params.editionId), {
  params: z.object({ editionId: zId }),
});
