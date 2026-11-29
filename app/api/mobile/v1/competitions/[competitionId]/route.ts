// /api/mobile/v1/competitions/[competitionId]
// Détail d'une compétition.
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(
  async ({ params, query }) => mobile.competition(params.competitionId, query.withEditions ?? true),
  { params: z.object({ competitionId: zId }), query: z.object({ withEditions: z.enum(["true", "false"]).transform((v) => v === "true").optional() }) },
);
