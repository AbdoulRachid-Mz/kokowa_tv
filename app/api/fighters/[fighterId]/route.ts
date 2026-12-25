import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getFighterById, updateFighter, deleteFighter } from '@/actions/fighters';
import { fighterSchema } from '@/validation/schemas';

interface RouteParams {
  params: Promise<{
    fighterId: string;
  }>;
}

export const GET = webRoute("Impossible de charger le lutteur.", async (request: NextRequest, { params }: RouteParams) => {
  const {fighterId} = await params
  const id = parseInt(fighterId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: `ID invalide ${id}` },
      { status: 400 }
    );
  }

  const withRelations = request.nextUrl.searchParams.get('with_relations') !== 'false';

  const result = await getFighterById(id, { with_relations: withRelations });

  return NextResponse.json(result);
}, { shared: true });

export const PUT = webRoute("Impossible de modifier le lutteur.", async (request: NextRequest, { params }: RouteParams) => {
      const {fighterId} = await params
  const id = parseInt(fighterId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const body = await request.json();

  const validatedData = fighterSchema.parse(body);

  // Simuler FormData pour l'action serveur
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

  const result = await updateFighter(id, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer le lutteur.", async (request: NextRequest, { params }: RouteParams) => {
  const {fighterId} = await params
  const id = parseInt(fighterId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const result = await deleteFighter(id);

  return NextResponse.json(result);
});
