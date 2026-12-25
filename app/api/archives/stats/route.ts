import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getArchiveFighterAchievementsStats } from '@/actions/archives';

export const GET = webRoute("Impossible de charger les statistiques.", async (request: NextRequest) => {
  const stats = await getArchiveFighterAchievementsStats();
  return NextResponse.json(stats);
});
