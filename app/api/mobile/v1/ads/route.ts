// /api/mobile/v1/ads
// Publicités actives (par emplacement).
import { z } from "zod";
import { mobileRoute, zPagination } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ query }) => mobile.advertisements(query), {
  query: zPagination.extend({ position: z.string().max(40).optional() }),
});
