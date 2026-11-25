// /api/mobile/v1/team
// Équipe Kokowa TV (profils publics).
import { mobileRoute } from "@/lib/server/mobile-route";
import * as mobile from "@/lib/services/mobile";

export const GET = mobileRoute(async () => mobile.team());
