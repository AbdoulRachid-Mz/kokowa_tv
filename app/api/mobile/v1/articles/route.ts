// /api/mobile/v1/articles
// Articles publiés.
import { z } from "zod";
import { mobileRoute, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ query, user }) => mobile.articles(query, user?.uid), {
  auth: "optional",
  query: zPagination.extend({
    type: z.enum(["news", "event", "announcement", "highlight", "interview", "analyse"]).optional(),
    language: z.enum(["fr", "ha", "en"]).optional(),
    search: z.string().trim().min(1).max(80).optional(),
  }),
});
