import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getPhaseGroups, createPhaseGroup } from '@/actions/phase-groups';

export const GET = webRoute("Impossible de charger les groupes.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  const filters = {
    phase_id: searchParams.has('phase_id') ? Number(searchParams.get('phase_id')) : undefined,
    search: searchParams.get('search') || undefined,
    page: searchParams.has('page') ? Number(searchParams.get('page')) : 1,
    limit: searchParams.has('limit') ? Number(searchParams.get('limit')) : 20,
    is_active: searchParams.get('is_active') !== 'true',
    with_phase: searchParams.get('with_phase') !== 'false',
    with_subGroups: searchParams.get('with_subGroups') !== 'false',
    with_matches: searchParams.get('with_matches') !== 'false',
  };

  const result = await getPhaseGroups(filters);
  return NextResponse.json(result);
});

export const POST = webRoute("Impossible d'enregistrer le groupe.", async (request: NextRequest) => {
  const body = await request.json();

  const formData = new FormData();
  Object.entries(body).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value.toString());
    }
  });

  const createSubGroups = body.create_sub_groups ? Number(body.create_sub_groups) : 0;
  const result = await createPhaseGroup(formData, { create_sub_groups: createSubGroups });
  console.log(formData)

  return NextResponse.json(result, { status: 201 });
});
