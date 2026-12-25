import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getMediaById, updateMedia, deleteMedia } from '@/actions/media';

interface Props {
  params: Promise<{ mediaId: string }>
}

export const GET = webRoute("Impossible de charger le média.", async (request: NextRequest, { params }: Props) => {
  const { mediaId } = await params;
  const idNum = Number(mediaId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de média invalide' }, { status: 400 });
  }

  const withRelations = request.nextUrl.searchParams.get('with_relations') !== 'false';
  const result = await getMediaById(idNum, { with_relations: withRelations });

  return NextResponse.json(result);
});

export const PUT = webRoute("Impossible de modifier le média.", async (request: NextRequest, { params }: Props) => {
  const { mediaId } = await params;
  const idNum = Number(mediaId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de média invalide' }, { status: 400 });
  }

  const formData = await request.formData();
  const result = await updateMedia(idNum, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer le média.", async (request: NextRequest, { params }: Props) => {
  const { mediaId } = await params;
  const idNum = Number(mediaId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de média invalide' }, { status: 400 });
  }

  const result = await deleteMedia(idNum);
  return NextResponse.json(result);
});
