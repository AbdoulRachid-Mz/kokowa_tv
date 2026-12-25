import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getPhaseById, updatePhase, deletePhase } from '@/actions/phases';

export const GET = webRoute("Impossible de charger la phase.", async (request: NextRequest, { params }: { params: Promise<{ phaseId: string }> }) => {
  const {phaseId} = await params;
  const phaseIdNumber = Number(phaseId);

  if (isNaN(phaseIdNumber)) {
    return NextResponse.json(
      { success: false, error: 'ID de phase invalide' },
      { status: 400 }
    );
  }

  const phase = await getPhaseById(phaseIdNumber);

  return NextResponse.json({
    success: true,
    data: phase
  });
});

export const PUT = webRoute("Impossible de modifier la phase.", async (request: NextRequest, { params }: { params: Promise<{ phaseId: string }> }) => {
  const {phaseId} = await params;
  const phaseIdNumber = Number(phaseId);

  if (isNaN(phaseIdNumber)) {
    return NextResponse.json(
      { success: false, error: 'ID de phase invalide' },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const result = await updatePhase(phaseIdNumber, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer la phase.", async (request: NextRequest, { params }: { params: Promise<{ phaseId: string }> }) => {
  const {phaseId} = await params;
  const phaseIdNumber = Number(phaseId);

  if (isNaN(phaseIdNumber)) {
    return NextResponse.json(
      { success: false, error: 'ID de phase invalide' },
      { status: 400 }
    );
  }

  const result = await deletePhase(phaseIdNumber);

  return NextResponse.json(result);
});
