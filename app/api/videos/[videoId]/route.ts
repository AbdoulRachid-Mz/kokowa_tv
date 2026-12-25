import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getVideoById, updateVideo, deleteVideo, incrementVideoViewCount, likeVideo } from '@/actions/videos';

interface Props {
  params: Promise<{ videoId: string }>
}

export const GET = webRoute("Impossible de charger la vidéo.", async (request: NextRequest, { params }: Props) => {
  const { videoId } = await params;
  const idNum = Number(videoId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de vidéo invalide' }, { status: 400 });
  }

  const result = await getVideoById(idNum);
  return NextResponse.json(result);
});

export const PUT = webRoute("Impossible de modifier la vidéo.", async (request: NextRequest, { params }: Props) => {
  const { videoId } = await params;
  const idNum = Number(videoId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de vidéo invalide' }, { status: 400 });
  }

  const formData = await request.formData();
  const result = await updateVideo(idNum, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer la vidéo.", async (request: NextRequest, { params }: Props) => {
  const { videoId } = await params;
  const idNum = Number(videoId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de vidéo invalide' }, { status: 400 });
  }

  const result = await deleteVideo(idNum);
  return NextResponse.json(result);
});
