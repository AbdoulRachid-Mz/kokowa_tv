import { webRoute } from "@/lib/server/web-route";
import { deleteArchiveFighterAchievement, getArchiveFighterAchievements,getArchiveFighterAchievement, updateArchiveFighterAchievement } from '@/actions/archives';
import { NextRequest, NextResponse } from 'next/server';

interface Props {
   params: Promise<{ archiveId: string }>
}
// GET /api/archives/[archiveId]
export const GET = webRoute("Impossible de charger l'archive.", async (request: NextRequest, { params }: Props) => {
  const {archiveId} = await params;
  const id = parseInt(archiveId, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'ID invalide' }, { status: 400 });
  }

  // Parse query parameters to get include options
  const searchParams = request.nextUrl.searchParams;
  const with_fighter = searchParams.get('with_fighter') === 'true';
  const with_edition = searchParams.get('with_edition') === 'true';
  const with_region = searchParams.get('with_region') === 'true';

  const result = await getArchiveFighterAchievement(id, {
    with_fighter,
    with_edition,
    with_region
  });

  return NextResponse.json(result);
});

// PUT /api/archives/[archiveId]
export const PUT = webRoute("Impossible de modifier l'archive.", async (request: NextRequest, { params }: Props) => {
  const {archiveId} = await params;
  const id = parseInt(archiveId, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'ID invalide' }, { status: 400 });
  }

  const formData = await request.formData();
  const result = await updateArchiveFighterAchievement(id, formData);

  return NextResponse.json(result);
});

// DELETE /api/archives/[archiveId]
export const DELETE = webRoute("Impossible de supprimer l'archive.", async (request: NextRequest, { params }: Props) => {
  const {archiveId} = await params;
  const id = parseInt(archiveId, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'ID invalide' }, { status: 400 });
  }

  const result = await deleteArchiveFighterAchievement(id);
  return NextResponse.json(result);
});
