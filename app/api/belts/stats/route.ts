import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getBeltStats } from '@/actions/belts';

export const GET = webRoute("Impossible de charger les statistiques.", async (request: NextRequest) => {
  const stats = await getBeltStats();

  return NextResponse.json(stats);
});
