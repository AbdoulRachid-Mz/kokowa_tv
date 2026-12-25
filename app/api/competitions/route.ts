import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getCompetitions, createCompetition } from '@/actions/competitions';
import { competitionSchema } from '@/validation/schemas';
import z from 'zod';

export const GET = webRoute("Impossible de charger les compétitions.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  const filters = {
    search: searchParams.get('search') || undefined,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
    status: searchParams.get('status') === 'all' ? undefined : searchParams.get('status') || undefined,
    region_id: searchParams.get('region_id') ? parseInt(searchParams.get('region_id')!) : undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
    with_region: searchParams.get('with_region') === "true",
    with_editions: searchParams.get('with_editions') === "true",
    with_phases: searchParams.get('with_phases') === "true",
    with_matches: searchParams.get('with_matches') === "true",
  };

  const result = await getCompetitions(filters);

  return NextResponse.json(result);
}, { shared: true });

export const POST = webRoute("Impossible d'enregistrer la compétition.", async (request: NextRequest) => {
  const contentType = request.headers.get('content-type') || '';
  let body: any;

  if (contentType.includes('application/json')) {
    body = await request.json();
  } else if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    body = Object.fromEntries(formData.entries());
  } else {
    // fallback: try JSON first, then form-data
    try {
      body = await request.json();
    } catch {
      const formData = await request.formData();
      body = Object.fromEntries(formData.entries());
    }
  }

  // Extraire le paramètre with_edition depuis le corps ou les query params
  const { searchParams } = new URL(request.url);
  const withEditionParam = body.with_edition ?? searchParams.get('with_edition');
  const with_edition = withEditionParam === 'true' || withEditionParam === true;

  // Supprimer le champ with_edition du body pour ne pas le valider dans le schema
  delete body.with_edition;

  // Valider les données
  const validatedData = competitionSchema.parse(body);

  // Convertir en FormData pour l'action serveur
  const formData = new FormData();
  Object.entries(validatedData).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value.toString());
    }
  });

  const result = await createCompetition(formData, { with_edition });

  return NextResponse.json(result);
});

