import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { addRegionToEdition, getEditionRegions, removeRegionFromEdition } from '@/actions/editions';

interface Props {
  params: Promise<{ editionId: string }>
}

export const GET = webRoute("Impossible de charger les éditions.", async (request: NextRequest, { params }: Props) => {
  const { editionId } = await params;
  const editionIdNum = Number(editionId);

  if (isNaN(editionIdNum)) {
    return NextResponse.json({ error: 'ID d\'édition invalide' }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);

  const filters = {
    search: searchParams.get('search') || undefined,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
    status: searchParams.get('status') || undefined,
    with_region: searchParams.get('with_region') !== 'false',
    sort_by: searchParams.get('sort_by') || 'name',
    sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'asc',
  };

  const result = await getEditionRegions(editionIdNum, filters);

  return NextResponse.json(result);
});

export const POST = webRoute("Impossible d'enregistrer l'édition.", async (request: NextRequest, { params }: Props) => {
  const { editionId } = await params;
  const editionIdNum = Number(editionId);

  if (isNaN(editionIdNum)) {
    return NextResponse.json({ error: 'ID d\'édition invalide' }, { status: 400 });
  }

  const body = await request.json();
  const { region_id, status = 'registered' } = body;

  if (!region_id) {
    return NextResponse.json({ error: 'ID de région requis' }, { status: 400 });
  }

  const result = await addRegionToEdition(editionIdNum, region_id, status);
  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer l'édition.", async (request: NextRequest, { params }: Props) => {
  const { editionId } = await params;
  const editionIdNum = Number(editionId);

  if (isNaN(editionIdNum)) {
    return NextResponse.json({ error: 'ID d\'édition invalide' }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const regionId = searchParams.get('region_id');

  if (!regionId) {
    return NextResponse.json({ error: 'ID de région requis' }, { status: 400 });
  }

  const result = await removeRegionFromEdition(editionIdNum, Number(regionId));
  return NextResponse.json(result);
});
