import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getBelts, createBelt, getBeltStats } from '@/actions/belts';

export const GET = webRoute("Impossible de charger les ceintures.", async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;

  const filters = {
    search: searchParams.get('search') || undefined,
    page: parseInt(searchParams.get('page') || '1'),
    limit: parseInt(searchParams.get('limit') || '20'),
    is_active: searchParams.has('is_active') ? searchParams.get('is_active') === 'true' : undefined,
    color: searchParams.get('color') || undefined,
    sort_by: searchParams.get('sort_by') as 'color' | 'created_at' | 'id' || 'color',
    sort_order: searchParams.get('sort_order') as 'asc' | 'desc' || 'asc',
  };

  const result = await getBelts(filters);

  return NextResponse.json(result);
});

export const POST = webRoute("Impossible d'enregistrer la ceinture.", async (request: NextRequest) => {
  const formData = await request.formData();
  const result = await createBelt(formData);

  return NextResponse.json(result);
});
