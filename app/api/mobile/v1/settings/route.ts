// /api/mobile/v1/settings
// Réglages publics de l'app, dont la version minimale exigée.
import { mobileRoute } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async () => mobile.appSettings());
