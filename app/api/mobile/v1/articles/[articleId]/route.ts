// /api/mobile/v1/articles/[articleId]
// Détail d'un article.
import { z } from "zod";
import { mobileRoute, zId } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async ({ params, user }) => mobile.article(params.articleId, user?.uid), {
  auth: "optional",
  params: z.object({ articleId: zId }),
});
