import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getCoachById, updateCoach, deleteCoach } from '@/actions/coaches';

interface RouteParams {
  params: Promise<{
    coachId: string;
  }>;
}

export const GET = webRoute("Impossible de charger l'entraîneur.", async (request: NextRequest, { params }: RouteParams) => {
  const {coachId} = await params
  const id = parseInt(coachId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const coach = await getCoachById(id);

  return NextResponse.json({ coach });
});

export const PUT = webRoute("Impossible de modifier l'entraîneur.", async (request: NextRequest, { params }: RouteParams) => {
  const {coachId} = await params
  const id = parseInt(coachId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const result = await updateCoach(id, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer l'entraîneur.", async (request: NextRequest, { params }: RouteParams) => {
      const {coachId} = await params
  const id = parseInt(coachId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const result = await deleteCoach(id);

  return NextResponse.json(result);
});
