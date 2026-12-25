import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getMobileAdvertisementById } from '@/actions/mobile/advertisements';

export const GET = webRoute("Impossible de charger la publicité.", async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const adIdNum = Number(id);

  if (isNaN(adIdNum)) {
    return NextResponse.json(
      { error: 'ID de publicité invalide' },
      { status: 400 }
    );
  }

  // Optional userId from query or auth context
  const url = new URL(req.url);
  const userId = url.searchParams.get('userId')
    ? Number(url.searchParams.get('userId'))
    : undefined;

  const result = await getMobileAdvertisementById(adIdNum, userId);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error?.message },
      { status: result.error?.code ?? 500 }
    );
  }

  return NextResponse.json(result, { status: 200 });
});
