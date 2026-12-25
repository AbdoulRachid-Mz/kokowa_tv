import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getPhaseGroupById, updatePhaseGroup, deletePhaseGroup } from '@/actions/phase-groups';

interface Props {
  params: Promise<{ groupId: string }>
}

export const GET = webRoute("Impossible de charger le groupe.", async (request: NextRequest, { params }: Props) => {
  const { groupId } = await params;
  const groupIdNum = Number(groupId);

  if (isNaN(groupIdNum)) {
    return NextResponse.json({ error: 'ID de groupe invalide' }, { status: 400 });
  }

  // Extract query parameters from the request URL
  const { searchParams } = new URL(request.url);
  const with_relations = searchParams.get('with_relations') !== 'false';
  const is_active = searchParams.get('is_active') !== 'false';
  const relations = {
    with_phase: searchParams.get('with_phase') !== 'false',
    with_edition: searchParams.get('with_edition') !== 'false',
    with_subGroups: searchParams.get('with_subGroups') !== 'false',
    with_matches: searchParams.get('with_matches') !== 'false',
    with_fighters: searchParams.get('with_fighters') !== 'false',
    with_regions: searchParams.get('with_regions') !== 'false',
    with_referees: searchParams.get('with_referees') !== 'false',
    with_belts: searchParams.get('with_belts') !== 'false',
  };

  const group = await getPhaseGroupById(groupIdNum, { with_relations, relations });
  return NextResponse.json(group);
});

export const PUT = webRoute("Impossible de modifier le groupe.", async (request: NextRequest, { params }: Props) => {
  const { groupId } = await params;
  const groupIdNum = Number(groupId);

  if (isNaN(groupIdNum)) {
    return NextResponse.json({ error: 'ID de groupe invalide' }, { status: 400 });
  }

  const body = await request.json();

  const formData = new FormData();
  Object.entries(body).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value.toString());
    }
  });

  const result = await updatePhaseGroup(groupIdNum, formData);
  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer le groupe.", async (request: NextRequest, { params }: Props) => {
  const { groupId } = await params;
  const groupIdNum = Number(groupId);

  if (isNaN(groupIdNum)) {
    return NextResponse.json({ error: 'ID de groupe invalide' }, { status: 400 });
  }

  const result = await deletePhaseGroup(groupIdNum);
  return NextResponse.json(result);
});
