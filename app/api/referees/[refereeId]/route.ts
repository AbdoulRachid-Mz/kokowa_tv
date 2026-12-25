// GET /ad/referees/[refereeId]
import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getRefereeById, updateReferee, deleteReferee } from '@/actions/referees';

interface Props {
 params: Promise<{ refereeId: string }>
}
export const GET = webRoute("Impossible de charger l'arbitre.", async (_req: NextRequest, { params }: Props) => {
  const {refereeId} = await params;
  const RId = Number(refereeId);
  if (isNaN(RId)) {
    return NextResponse.json({ error: 'ID invalide' }, { status: 400 });
  }

  const referee = await getRefereeById(RId, { with_relations: true });
  return NextResponse.json(referee);
});

// PUT /admin/referees/[refereeId]
export const PUT = webRoute("Impossible de modifier l'arbitre.", async (req: NextRequest, { params }: Props) => {
  const {refereeId} = await params;
  const RId = Number(refereeId);
  if (isNaN(RId)) {
    return NextResponse.json({ error: 'ID invalide' }, { status: 400 });
  }

  const body = await req.json();
  const result = await updateReferee(RId, body);

  return NextResponse.json(result);
});

// DELETE /admin/referees/[refereeId]
export const DELETE = webRoute("Impossible de supprimer l'arbitre.", async (_req: NextRequest, { params }: Props) => {
  const {refereeId} = await params;
  const RId = Number(refereeId);
  if (isNaN(RId)) {
    return NextResponse.json({ error: 'ID invalide' }, { status: 400 });
  }

  await deleteReferee(RId);
  return NextResponse.json({ success: true });
});
