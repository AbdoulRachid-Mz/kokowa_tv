import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getMediaStats } from '@/actions/media';

export const GET = webRoute("Impossible de charger les statistiques.", async (request: NextRequest) => {
  const stats = await getMediaStats();

  return NextResponse.json(stats);
});
