import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getInteractionById, deleteInteraction } from '@/actions/interactions';

interface Props {
  params: Promise<{ interactionId: string }>
}

export const GET = webRoute("Impossible de charger la réaction.", async (request: NextRequest, { params }: Props) => {
  const { interactionId } = await params;
  const idNum = Number(interactionId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID d\'interaction invalide' }, { status: 400 });
  }

  const withRelations = request.nextUrl.searchParams.get('with_relations') !== 'false';
  const result = await getInteractionById(idNum, { with_relations: withRelations });

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer la réaction.", async (request: NextRequest, { params }: Props) => {
  const { interactionId } = await params;
  const idNum = Number(interactionId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID d\'interaction invalide' }, { status: 400 });
  }

  const result = await deleteInteraction(idNum);
  return NextResponse.json(result);
});
