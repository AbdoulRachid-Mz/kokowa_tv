// /api/mobile/v1/editions/latest
// Édition en cours (la plus récente).
import { mobileRoute } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async () => mobile.latestEdition());
