import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getCoachStats } from '@/actions/coaches';

export const GET = webRoute("Impossible de charger les statistiques.", async (request: NextRequest) => {
  const stats = await getCoachStats();

  return NextResponse.json({ stats });
});
