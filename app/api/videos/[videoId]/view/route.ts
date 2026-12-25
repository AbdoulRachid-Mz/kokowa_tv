import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { incrementVideoViewCount } from '@/actions/videos';

interface Props {
  params: Promise<{ videoId: string }>
}

export const PATCH = webRoute("Impossible de modifier la vidéo.", async (request: NextRequest, { params }: Props) => {
  const { videoId } = await params;
  const idNum = Number(videoId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de vidéo invalide' }, { status: 400 });
  }

  const result = await incrementVideoViewCount(idNum);
  return NextResponse.json(result);
});
