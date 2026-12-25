import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getAppSettings, createAppSetting, getAllAppSettings, getPublicAppSettings } from '@/actions/app-settings';

export const GET = webRoute("Impossible de charger les réglages.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  // Endpoint pour les settings publics
  if (searchParams.get('public') === 'true') {
    const result = await getPublicAppSettings();
    return NextResponse.json(result);
  }

  // Endpoint pour tous les settings (typés)
  if (searchParams.get('all') === 'true') {
    const result = await getAllAppSettings();
    return NextResponse.json(result);
  }

  const filters = {
    category: searchParams.get('category') || undefined,
    is_public: searchParams.get('is_public') ? searchParams.get('is_public') === 'true' : undefined,
    is_editable: searchParams.get('is_editable') ? searchParams.get('is_editable') === 'true' : undefined,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 100,
  };

  const result = await getAppSettings(filters);

  return NextResponse.json(result);
});

// export async function POST(request: NextRequest) {
//   try {
//     const formData = await request.formData();
//     const result = await createAppSetting(formData);
    
