import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getInteractions, createInteraction, getInteractionStats } from '@/actions/interactions';

export const GET = webRoute("Impossible de charger les réactions.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  // Route pour les statistiques
  if (searchParams.get('stats')) {
    const entityType = searchParams.get('entity_type') || undefined;
    const entityId = searchParams.get('entity_id') ? parseInt(searchParams.get('entity_id')!) : undefined;

    const result = await getInteractionStats(entityType, entityId);
    return NextResponse.json(result);
  }

  const filters = {
    user_id: searchParams.get('user_id') ? parseInt(searchParams.get('user_id')!) : undefined,
    entity_type: searchParams.get('entity_type') || undefined,
    entity_id: searchParams.get('entity_id') ? parseInt(searchParams.get('entity_id')!) : undefined,
    interaction_type: searchParams.get('interaction_type') || undefined,
    search: searchParams.get('search') || undefined,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
    with_user: searchParams.get('with_user') !== 'false',
  };

  const result = await getInteractions(filters);

  return NextResponse.json(result);
});

export const POST = webRoute("Impossible d'enregistrer la réaction.", async (request: NextRequest) => {
  const json = await request.json();
  const result = await createInteraction(json);

  return NextResponse.json(result);
});
