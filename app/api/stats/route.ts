import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getStats, getRecentActivities } from '@/actions/stats';

export const GET = webRoute("Impossible de charger les statistiques.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  // Parse filters
  const filters = {
    entity: searchParams.get('entity') || undefined,
    statId: searchParams.get('statId') || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
    region_id: searchParams.get('region_id') ? parseInt(searchParams.get('region_id')!) : undefined,
    edition_id: searchParams.get('edition_id') ? parseInt(searchParams.get('edition_id')!) : undefined,
    competition_id: searchParams.get('competition_id') ? parseInt(searchParams.get('competition_id')!) : undefined,
    year: searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined,
    month: searchParams.get('month') ? parseInt(searchParams.get('month')!) : undefined,
    group_by: searchParams.get('group_by') as any || 'month',
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 10,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    sort_by: searchParams.get('sort_by') || undefined,
    sort_order: searchParams.get('sort_order') as 'asc' | 'desc' || 'desc'
  };

  // Récupérer les statistiques
  const result = await getStats(filters);

  return NextResponse.json({
    success: true,
    ...result,
    timestamp: new Date().toISOString()
  });
});

// Route pour les activités récentes
export const POST = webRoute("Impossible d'enregistrer les statistiques.", async (request: NextRequest) => {
  const body = await request.json();
  const { action, limit = 10, filters = {} } = body;

  if (action === 'recent_activities') {
    const activities = await getRecentActivities(limit);
    return NextResponse.json({
      success: true,
      data: activities,
      metadata: { total: activities.length },
      timestamp: new Date().toISOString()
    });
  }

  return NextResponse.json(
    {
      success: false,
      error: 'Action non supportée',
      timestamp: new Date().toISOString()
    },
    { status: 400 }
  );
});
