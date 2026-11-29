// /api/mobile/v1/fighters
// Liste des lutteurs (recherche, région, champions).
import { z } from "zod";
import { mobileRoute, zId, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ query, user }) => mobile.fighters(query, user?.uid), {
  auth: "optional",
  query: zPagination.extend({
    search: z.string().trim().min(1).max(80).optional(),
    regionId: zId.optional(),
    isChampion: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
    isActive: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
    achievementFilter: z.enum(["champion", "finalist", "medalist", "all"]).optional(),
  }),
});
