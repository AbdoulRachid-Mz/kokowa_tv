import { webRoute } from "@/lib/server/web-route";
import { getFightersForSelect } from '@/actions/fighters';
import { NextRequest, NextResponse } from 'next/server';

export const GET = webRoute("Impossible de charger les lutteurs.", async (request: NextRequest) => {
  const fighters = await getFightersForSelect();
  return NextResponse.json(fighters);
});
