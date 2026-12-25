import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getFighterTransferById, updateFighterTransfer, deleteFighterTransfer } from '@/actions/fighter-transfers';
import { getCurrentUser } from '@/lib/auth';
// import { getCurrentUser } from '@/lib/auth';

interface RouteParams {
  params: Promise<{
    transferId: string;
  }>;
}

export const GET = webRoute("Impossible de charger le transfert.", async (request: NextRequest, { params }: RouteParams) => {
  const {transferId} = await params
  const id = parseInt(transferId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const transfer = await getFighterTransferById(id);

  return NextResponse.json({ transfer });
});

export const PUT = webRoute("Impossible de modifier le transfert.", async (request: NextRequest, { params }: RouteParams) => {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401 }
    );
  }

  const {transferId} = await params
  const id = parseInt(transferId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const result = await updateFighterTransfer(id, formData, user.user_id);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer le transfert.", async (request: NextRequest, { params }: RouteParams) => {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401 }
    );
  }

  const {transferId} = await params
  const id = parseInt(transferId);

  if (isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400 }
    );
  }

  const result = await deleteFighterTransfer(id);

  return NextResponse.json(result);
});
