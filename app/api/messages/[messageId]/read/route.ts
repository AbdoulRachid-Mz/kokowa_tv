import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { markMessageAsRead } from '@/actions/messages';

interface Props {
  params: Promise<{ messageId: string }>
}

export const PATCH = webRoute("Impossible de modifier le message.", async (request: NextRequest, { params }: Props) => {
  const { messageId } = await params;
  const idNum = Number(messageId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de message invalide' }, { status: 400 });
  }

  const result = await markMessageAsRead(idNum);
  return NextResponse.json(result);
});
