import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import {
  getEditionById,
  updateEdition,
  deleteEdition,
  getEditions,
} from '@/actions/editions';

export const GET = webRoute("Impossible de charger l'édition.", async (request: NextRequest, { params }: { params: Promise<{ editionId: string }> }) => {
  const {editionId} = await params
  const EId = Number(editionId);
  if (isNaN(EId)) {
    return NextResponse.json({ error: "ID d'édition invalide" }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const with_competition = searchParams.get('with_competition') !== 'false';
  const with_fighters = searchParams.get('with_fighters') !== 'false';
  const with_regions = searchParams.get('with_regions') !== 'false';
  const with_phases = searchParams.get('with_phases') !== 'false';

  const edition = await getEditionById(EId, {
    with_relations: with_competition || with_fighters || with_regions || with_phases,
  });

  return NextResponse.json(edition);
}, { shared: true });

export const PUT = webRoute("Impossible de modifier l'édition.", async (request: NextRequest, { params }: { params: Promise<{ editionId: string }> }) => {
    const {editionId} = await params;
  const EId = Number(editionId);
  if (isNaN(EId)) {
    return NextResponse.json({ error: "ID d'édition invalide" }, { status: 400 });
  }

  const body = await request.formData();
  const result = await updateEdition(EId, body);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer l'édition.", async (request: NextRequest, { params }: { params: Promise<{ editionId: string }> }) => {
  const {editionId} = await params;
  const EId = Number(editionId);
  if (isNaN(EId)) {
    return NextResponse.json({ error: "ID d'édition invalide" }, { status: 400 });
  }

  const result = await deleteEdition(EId);
  return NextResponse.json(result);
});
