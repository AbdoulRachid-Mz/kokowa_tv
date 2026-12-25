import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { setMatchDraw } from '@/actions/matches';

export const POST = webRoute("Impossible d'enregistrer le combat.", async (request: NextRequest, { params }: { params: Promise<{ matchId: string }> }) => {
  const { matchId } = await params;
  const id = Number(matchId);

  if (isNaN(id)) {
    return NextResponse.json(
      { success: false, error: 'ID de combat invalide' },
      { status: 400 }
    );
  }

  const result = await setMatchDraw(id);

  return NextResponse.json(result);
});
