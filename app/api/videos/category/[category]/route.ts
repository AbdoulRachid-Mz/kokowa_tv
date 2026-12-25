import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getVideosByCategory } from '@/actions/videos';

interface Props {
  params: Promise<{ category: string }>
}

export const GET = webRoute("Impossible de charger la vidéo.", async (request: NextRequest, { params }: Props) => {
  const { category } = await params;

  if (!category) {
    return NextResponse.json({ error: 'Catégorie requise' }, { status: 400 });
  }

  const videos = await getVideosByCategory(category);
  return NextResponse.json(videos);
});
