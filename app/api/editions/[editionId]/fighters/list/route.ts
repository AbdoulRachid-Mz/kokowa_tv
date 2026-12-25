import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getEditionFighters } from '@/actions/editions';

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
    region_id: searchParams.get('region_id') ? parseInt(searchParams.get('region_id')!) : undefined,
    with_region: searchParams.get('with_region') !== 'false',
    with_fighter: searchParams.get('with_fighter') !== 'false',
    sort_by: searchParams.get('sort_by') || 'ranking',
    sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'asc',
  };

  const result = await getEditionFighters(editionIdNum, filters);

  return NextResponse.json(result);
});
