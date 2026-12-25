import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getVideos, createVideo, getLiveVideos, getFeaturedVideos, getPopularVideos, getVideoStats } from '@/actions/videos';
import { VideoFilters } from '@/types';

export const GET = webRoute("Impossible de charger les vidéos.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  // Routes spéciales
  if (searchParams.get('live')) {
    const result = await getLiveVideos();
    return NextResponse.json(result);
  }

  if (searchParams.get('featured')) {
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 10;
    const result = await getFeaturedVideos(limit);
    return NextResponse.json(result);
  }

  if (searchParams.get('popular')) {
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 10;
    const result = await getPopularVideos(limit);
    return NextResponse.json(result);
  }

  if (searchParams.get('stats')) {
    const result = await getVideoStats();
    return NextResponse.json(result);
  }

  const filters = {
    type: searchParams.get('type') || undefined,
    category: searchParams.get('category') || undefined,
    is_live: searchParams.get('is_live') ? searchParams.get('is_live') === 'true' : undefined,
    is_featured: searchParams.get('is_featured') ? searchParams.get('is_featured') === 'true' : undefined,
    with_duration: searchParams.get('with_duration') !== 'false',
    search: searchParams.get('search') || undefined,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
  };

  const result = await getVideos(filters as VideoFilters);

  return NextResponse.json(result);
});

export const POST = webRoute("Impossible d'enregistrer la vidéo.", async (request: NextRequest) => {
  const formData = await request.formData();
  const result = await createVideo(formData);

  return NextResponse.json(result);
});
