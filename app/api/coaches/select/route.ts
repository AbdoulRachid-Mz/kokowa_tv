import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getCoachesForSelect } from '@/actions/coaches';

export const GET = webRoute("Impossible de charger les entraîneurs.", async (request: NextRequest) => {
  const coaches = await getCoachesForSelect();

  return NextResponse.json({ coaches });
});
