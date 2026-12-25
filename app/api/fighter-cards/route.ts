import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getFighterCards, createFighterCard } from '@/actions/fighter-cards';

export const GET = webRoute("Impossible de charger les cartons.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  const filters = {
    fighter_id: searchParams.get('fighter_id') ? parseInt(searchParams.get('fighter_id')!) : undefined,
    match_id: searchParams.get('match_id') ? parseInt(searchParams.get('match_id')!) : undefined,
    card_type: searchParams.get('card_type') || undefined,
    is_cancelled: searchParams.get('is_cancelled') ? searchParams.get('is_cancelled') === 'true' : undefined,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
    with_fighter: searchParams.get('with_fighter') !== 'false',
    with_match: searchParams.get('with_match') !== 'false',
  };

  const result = await getFighterCards(filters);

  return NextResponse.json(result);
});

export const POST = webRoute("Impossible d'enregistrer le carton.", async (request: NextRequest) => {
  const formData = await request.formData();
  const result = await createFighterCard(formData);

  return NextResponse.json(result);
});
