import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getRegionById, updateRegion, deleteRegion } from '@/actions/regions';

export const GET = webRoute("Impossible de charger la région.", async (_: NextRequest, { params }: { params: Promise<{ regionId: string }> }) => {
  const {regionId} = await params;
  const regionIdNumber = Number(regionId);
  if (isNaN(regionIdNumber)) {
    return NextResponse.json({ error: 'ID de région invalide' }, { status: 400 });
  }

  const region = await getRegionById(regionIdNumber);
  if (!region) {
    return NextResponse.json({ error: 'Région non trouvée' }, { status: 404 });
  }

  return NextResponse.json(region);
}, { shared: true });

export const PUT = webRoute("Impossible de modifier la région.", async (request: NextRequest, { params }: { params: Promise<{ regionId: string }> }) => {
  const {regionId} = await params;
  const regionIdNumber = Number(regionId);
  if (isNaN(regionIdNumber)) {
    return NextResponse.json({ error: 'ID de région invalide' }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch (err) {
    return NextResponse.json({ error: 'Données illisibles' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 });
  }

  const formData = new FormData();
  if (body.name !== undefined) formData.append('name', body.name);
  if (body.code !== undefined) formData.append('code', body.code);
  if (body.description !== undefined) formData.append('description', body.description || "");
  if (body.flag_image !== undefined) formData.append('flag_image', body.flag_image || null);
  if (body.color !== undefined) formData.append('color', body.color);
  const updated = await updateRegion(regionIdNumber, formData);
  if (!updated || updated.success === false) {
    return NextResponse.json({ error: 'Région non trouvée' }, { status: 404 });
  }
  return NextResponse.json(updated);
});

export const DELETE = webRoute("Impossible de supprimer la région.", async (_: NextRequest, { params }: { params: Promise<{ regionId: string }> }) => {
  const {regionId} = await params;
  const regionIdNumber = Number(regionId);
  if (isNaN(regionIdNumber)) {
    return NextResponse.json({ error: 'ID de région invalide' }, { status: 400 });
  }
  await deleteRegion(regionIdNumber);
  return NextResponse.json({ message: 'Région supprimée' });
});
