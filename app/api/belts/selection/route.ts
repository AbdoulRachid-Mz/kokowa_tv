import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getActiveBeltsForSelection } from '@/actions/belts';

export const GET = webRoute("Impossible de charger les ceintures.", async (request: NextRequest) => {
  const belts = await getActiveBeltsForSelection();

  return NextResponse.json(belts);
});
