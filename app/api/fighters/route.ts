import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getFighters, createFighter } from '@/actions/fighters';
import { fighterSchema } from '@/validation/schemas';

export const GET = webRoute("Impossible de charger les lutteurs.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  // Reading and validating parameters
  const limitParam = searchParams.get('limit');
  const pageParam = searchParams.get('page');
  const offsetParam = searchParams.get('offset');
  const orderByParam = searchParams.get('orderBy');
  const orderParam = searchParams.get('order');
  const searchParam = searchParams.get('search');

  // Conversion and default values
  const rawLimit = limitParam ? Number(limitParam) : 20;
  // allow ALL mode
  const limit = isNaN(rawLimit) ? 20 : rawLimit;
  // Support both page param and offset-based page calculation
  const page = pageParam
    ? Math.max(1, parseInt(pageParam))
    : offsetParam
      ? (limit > 0 ? Math.floor(Math.max(0, Number(offsetParam)) / limit) + 1 : 1)
      : 1;
  const orderBy =
    orderByParam === 'ranking' || orderByParam === 'id' || orderByParam === 'name'
      ? orderByParam
      : 'name';
  const order = orderParam === 'DESC' ? 'DESC' : 'ASC';
  const search = searchParam ?? '';

  // Call the retrieval method
  const fighters = await getFighters({
    limit,
    page,
    search,
    region_id: searchParams.get('region_id') ? parseInt(searchParams.get('region_id')!) : undefined,
    not_in_edition: searchParams.get('not_in_edition') ? parseInt(searchParams.get('not_in_edition')!) : undefined,
    is_active: searchParams.get('is_active') === '1'
      ? true
      : searchParams.get('is_active') === '0'
      ? false
      : undefined,
    is_champion: searchParams.get('is_champion') === '1',
    min_ranking: searchParams.get('min_ranking') ? parseInt(searchParams.get('min_ranking')!) : undefined,
    max_ranking: searchParams.get('max_ranking') ? parseInt(searchParams.get('max_ranking')!) : undefined,
    with_region: searchParams.get('with_region') !== "false",
    with_achievements: searchParams.get('with_achievements') !== "false",
  });

  return NextResponse.json({
    data: fighters.data,
    pagination: {
      page: fighters.pagination.page,
      limit: fighters.pagination.limit,
      total: fighters.pagination.total,
      totalPages: fighters.pagination.totalPages,
    },
    orderBy,
    order,
    search,
  });
}, { shared: true });

export const POST = webRoute("Impossible d'enregistrer le lutteur.", async (request: NextRequest) => {
  const formData = await request.formData();

  // Convertir FormData en objet brut
  const rawData: Record<string, any> = {};
  formData.forEach((value, key) => {
    rawData[key] = value;
  });

  // Nettoyage et validation
  const cleanedData = {
    first_name: rawData.first_name as string,
    last_name: rawData.last_name as string,
    nickname: rawData.nickname || undefined,
    birth_date: rawData.birth_date || undefined,
    birth_place: rawData.birth_place || undefined,
    region_id: rawData.region_id ? Number(rawData.region_id) : undefined,
    height: rawData.height ? Number(rawData.height) : undefined,
    weight: rawData.weight ? Number(rawData.weight) : undefined,
    profile_image: rawData.profile_image || undefined,
    cover_image: rawData.cover_image || undefined,
    bio: rawData.bio || undefined,
    fighting_style: rawData.fighting_style || undefined,
    debut_year: rawData.debut_year ? Number(rawData.debut_year) : undefined,
    ranking: rawData.ranking ? Number(rawData.ranking) : 999,
    is_active: rawData.is_active === "true",
    is_champion: rawData.is_champion === "true",
  };

  const validatedData = fighterSchema.parse(cleanedData);

  // Appel à la fonction d’action
  const result = await createFighter(validatedData);

  return NextResponse.json(result);
});
