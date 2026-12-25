import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getTransferStats } from '@/actions/fighter-transfers';

export const GET = webRoute("Impossible de charger les statistiques.", async (request: NextRequest) => {
  const stats = await getTransferStats();

  return NextResponse.json({ stats });
});
