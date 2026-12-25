import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getRegions, createRegion } from '@/actions/regions';

export const GET = webRoute("Impossible de charger les régions.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  // Lecture et validation des paramètres
  const limitParam = searchParams.get("limit");
  const pageParam = searchParams.get("page");
  const offsetParam = searchParams.get("offset");
  const orderByParam = searchParams.get("orderBy");
  const orderParam = searchParams.get("order");
  const searchParam = searchParams.get("search");

  // Conversion et valeurs par défaut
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
    orderByParam === "code" || orderByParam === "id" || orderByParam === "name"
      ? orderByParam
      : "name";
  const order = orderParam === "DESC" ? "DESC" : "ASC";
  const search = searchParam ?? "";

  // Appel à la méthode de récupération
  const regions = await getRegions({
    limit,
    page,
    search,
    with_fighters: searchParams.get("with_fighters") !== "false",
    with_coach: searchParams.get("with_coach") !== 'false',
    with_competitions: searchParams.get("with_competitions") !== "false",
    not_in_edition: searchParams.get('not_in_edition') ? parseInt(searchParams.get('not_in_edition')!) : undefined,
  });


  return NextResponse.json({
    data: regions.data,
    pagination: {
      page: regions.pagination.page,
      limit: regions.pagination.limit,
      total: regions.pagination.total,
      totalPages: regions.pagination.totalPages,
    },
    orderBy,
    order,
    search,
  });
}, { shared: true });

export const POST = webRoute("Impossible d'enregistrer la région.", async (request: NextRequest) => {
  const formData = await request.formData();
  const newRegion = await createRegion(formData);
  return NextResponse.json(newRegion, { status: 201 });
});
