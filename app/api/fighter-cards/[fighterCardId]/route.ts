import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getFighterCardById, updateFighterCard, deleteFighterCard } from '@/actions/fighter-cards';

interface Props {
  params: Promise<{ fighterCardId: string }>
}

export const GET = webRoute("Impossible de charger le carton.", async (request: NextRequest, { params }: Props) => {
  const { fighterCardId } = await params;
  const idNum = Number(fighterCardId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de carton invalide' }, { status: 400 });
  }

  const result = await getFighterCardById(idNum);
  return NextResponse.json(result);
});

export const PUT = webRoute("Impossible de modifier le carton.", async (request: NextRequest, { params }: Props) => {
  const { fighterCardId } = await params;
  const idNum = Number(fighterCardId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de carton invalide' }, { status: 400 });
  }

  const formData = await request.formData();
  const result = await updateFighterCard(idNum, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer le carton.", async (request: NextRequest, { params }: Props) => {
  const { fighterCardId } = await params;
  const idNum = Number(fighterCardId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de carton invalide' }, { status: 400 });
  }

  const result = await deleteFighterCard(idNum);
  return NextResponse.json(result);
});
