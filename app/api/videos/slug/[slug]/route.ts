import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getVideoBySlug } from '@/actions/videos';

interface Props {
  params: Promise<{ slug: string }>
}

export const GET = webRoute("Impossible de charger la vidéo.", async (request: NextRequest, { params }: Props) => {
  const { slug } = await params;

  if (!slug) {
    return NextResponse.json({ error: 'Slug de vidéo requis' }, { status: 400 });
  }

  const result = await getVideoBySlug(slug);
  return NextResponse.json(result);
});
