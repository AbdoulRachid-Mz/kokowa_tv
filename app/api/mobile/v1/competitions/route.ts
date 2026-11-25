// /api/mobile/v1/competitions
// Liste des compétitions.
import { z } from "zod";
import { mobileRoute } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ query }) => mobile.competitions(query.withEditions ?? true), {
  query: z.object({ withEditions: z.enum(["true", "false"]).transform((v) => v === "true").optional() }),
});
