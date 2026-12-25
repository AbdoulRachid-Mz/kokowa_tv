import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getEditionById } from '@/actions/editions';

export const GET = webRoute("Impossible de charger les statistiques.", async (request: NextRequest, { params }: { params: Promise<{ editionId: string }> }) => {
  const { editionId } = await params;
  const editionIdNumber = Number(editionId);
  if (isNaN(editionIdNumber)) {
    return NextResponse.json({ error: "ID d'édition invalide" }, { status: 400 });
  }

  const edition = await getEditionById(editionIdNumber, { with_relations: true });
  if (!edition) {
    return NextResponse.json({ error: 'Édition non trouvée' }, { status: 404 });
  }

  // Compute stats from relations
  const stats = {
    total_fighters: edition.fighters?.length ?? 0,
    total_regions: edition.regions?.length ?? 0,
    total_phases: edition.phases?.length ?? 0,
    fighters_by_status: (edition.fighters ?? []).reduce((acc: Record<string, number>, f: any) => {
      acc[f.status] = (acc[f.status] || 0) + 1;
      return acc;
    }, {}),
    regions_by_status: (edition.regions ?? []).reduce((acc: Record<string, number>, r: any) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    }, {}),
    completed_phases: (edition.phases ?? []).filter((p: any) => p.is_completed).length,
    ongoing_phases: (edition.phases ?? []).filter((p: any) => !p.is_completed).length,
  };

  return NextResponse.json(stats);
});

export const POST = webRoute("Impossible d'enregistrer les statistiques.", async (request: NextRequest, { params }: { params: Promise<{ editionId: string }> }) => {
  const { editionId } = await params;
  const editionIdNumber = Number(editionId);
  if (isNaN(editionIdNumber)) {
    return NextResponse.json({ error: "ID d'édition invalide" }, { status: 400 });
  }

  const body = await request.json();

  // Optional: allow custom stat computation via body
  const edition = await getEditionById(editionIdNumber, { with_relations: true });
  if (!edition) {
    return NextResponse.json({ error: 'Édition non trouvée' }, { status: 404 });
  }

  const stats = {
    total_fighters: edition.fighters?.length ?? 0,
    total_regions: edition.regions?.length ?? 0,
    total_phases: edition.phases?.length ?? 0,
    fighters_by_status: (edition.fighters ?? []).reduce((acc: Record<string, number>, f: any) => {
      acc[f.status] = (acc[f.status] || 0) + 1;
      return acc;
    }, {}),
    regions_by_status: (edition.regions ?? []).reduce((acc: Record<string, number>, r: any) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    }, {}),
    completed_phases: (edition.phases ?? []).filter((p: any) => p.is_completed).length,
    ongoing_phases: (edition.phases ?? []).filter((p: any) => !p.is_completed).length,
    ...(body.extraStats || {}),
  };

  return NextResponse.json(stats);
});
