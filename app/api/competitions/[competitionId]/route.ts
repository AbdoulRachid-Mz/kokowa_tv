import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getCompetitionById, getCompetitionIdBySlug, updateCompetition, deleteCompetition } from '@/actions/competitions';
import { competitionSchema } from '@/validation/schemas';
import z from 'zod';

interface RouteParams {
  params: Promise<{
    competitionId: string;
  }>;
}

export const GET = webRoute("Impossible de charger la compétition.", async (request: NextRequest, { params }: RouteParams) => {
  const {competitionId} = await params
  // Numéro (« 20 ») ou slug (« competition-test », utilisé par les liens du site)
  const id = /^\d+$/.test(competitionId)
    ? parseInt(competitionId)
    : (await getCompetitionIdBySlug(competitionId)) ?? NaN;

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const withRelations = request.nextUrl.searchParams.get('with_relations') !== 'false';

  const competition = await getCompetitionById(id, { with_relations: withRelations });

  return NextResponse.json(competition);
}, { shared: true });

export const PUT = webRoute("Impossible de modifier la compétition.", async (request: NextRequest, { params }: RouteParams) => {
  const {competitionId} = await params
  const id = parseInt(competitionId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const contentType = request.headers.get('content-type') || '';
  let body: any;

  if (contentType.includes('application/json')) {
    body = await request.json();
  } else if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    body = Object.fromEntries(formData.entries());
  } else {
    try {
      body = await request.json();
    } catch {
      const formData = await request.formData();
      body = Object.fromEntries(formData.entries());
    }
  }

  console.log('Update request body:', body);

  // Valider les données
  const validatedData = competitionSchema.parse(body);

  // Convertir en FormData pour l'action serveur
  const formData = new FormData();
  Object.entries(validatedData).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value.toString());
    }
  });

  const result = await updateCompetition(Number(id), formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer la compétition.", async (request: NextRequest, { params }: RouteParams) => {
          const {competitionId} = await params
  const id = parseInt(competitionId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const result = await deleteCompetition(id);

  return NextResponse.json(result);
});
