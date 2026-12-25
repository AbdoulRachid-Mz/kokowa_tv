import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getBeltById, updateBelt, deleteBelt, toggleBeltStatus } from '@/actions/belts';

export const GET = webRoute("Impossible de charger la ceinture.", async (request: NextRequest, { params }: { params: Promise<{ beltId: string }> }) => {
  const {beltId} = await params
  const id = parseInt(beltId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const belt = await getBeltById(id);

  return NextResponse.json(belt);
});

export const PUT = webRoute("Impossible de modifier la ceinture.", async (request: NextRequest, { params }: { params: Promise<{ beltId: string }> }) => {
  const {beltId} = await params
  const id = parseInt(beltId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const result = await updateBelt(id, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer la ceinture.", async (request: NextRequest, { params }: { params: Promise<{ beltId: string }> }) => {
  const {beltId} = await params
  const id = parseInt(beltId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const result = await deleteBelt(id);

  return NextResponse.json(result);
});

