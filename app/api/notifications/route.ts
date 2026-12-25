import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getNotifications, createNotification } from '@/actions/notifications';
import { NotificationFilters } from '@/types';

export const GET = webRoute("Impossible de charger les notifications.", async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);

  const filters = {
    user_id: searchParams.get('user_id') ? parseInt(searchParams.get('user_id')!) : undefined,
    notification_type: searchParams.get('notification_type') || undefined,
    is_read: searchParams.get('is_read') ? searchParams.get('is_read') === 'true' : undefined,
    priority: searchParams.get('priority') as 'low' | 'medium' | 'high' || undefined,
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
    with_user: searchParams.get('with_user') !== 'false',
  };

  const result = await getNotifications(filters as NotificationFilters);

  return NextResponse.json(result);
});

export const POST = webRoute("Impossible d'enregistrer la notification.", async (request: NextRequest) => {
  const formData = await request.formData();
  const result = await createNotification(formData);

  return NextResponse.json(result);
});
