// /api/mobile/v1/regions
// Liste des régions.
import { mobileRoute } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async () => mobile.regions());
