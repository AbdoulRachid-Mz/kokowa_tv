import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { refereeSchema } from '@/validation/schemas';
import { createReferee, getReferees } from '@/actions/referees';

export const GET = webRoute("Impossible de charger les arbitres.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  const filters = {
    search: searchParams.get('search') || undefined,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
    region_id: searchParams.get('region_id') ? parseInt(searchParams.get('region_id')!) : undefined,
    is_active: searchParams.get('is_active') !== null ? searchParams.get('is_active') === 'true' : undefined,
    certification_level: searchParams.get('certification_level') || undefined,
    experience_min: searchParams.get('experience_min') ? parseInt(searchParams.get('experience_min')!) : undefined,
    with_region: searchParams.get('with_region') !== 'false',
    with_sub_groups: searchParams.get('with_sub_groups') !== 'false',
  };

  const result = await getReferees(filters);

  return NextResponse.json(result);
});

export const POST = webRoute("Impossible d'enregistrer l'arbitre.", async (request: NextRequest) => {
  const body = await request.json();

  const validatedData = refereeSchema.parse(body);

  const formData = new FormData();
  Object.entries(validatedData).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (typeof value === 'boolean') {
        formData.append(key, value.toString());
      } else {
        formData.append(key, value.toString());
      }
    }
  });

  const result = await createReferee(formData);

  return NextResponse.json(result);
});
