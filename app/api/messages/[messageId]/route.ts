import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getMessageById, updateMessage, deleteMessage, markMessageAsRead, likeMessage } from '@/actions/messages';

interface Props {
  params: Promise<{ messageId: string }>
}

export const GET = webRoute("Impossible de charger le message.", async (request: NextRequest, { params }: Props) => {
  const { messageId } = await params;
  const idNum = Number(messageId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de message invalide' }, { status: 400 });
  }

  const withRelations = request.nextUrl.searchParams.get('with_relations') !== 'false';
  const result = await getMessageById(idNum, { with_relations: withRelations });

  return NextResponse.json(result);
});

export const PUT = webRoute("Impossible de modifier le message.", async (request: NextRequest, { params }: Props) => {
  const { messageId } = await params;
  const idNum = Number(messageId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de message invalide' }, { status: 400 });
  }

  const formData = await request.formData();
  const result = await updateMessage(idNum, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer le message.", async (request: NextRequest, { params }: Props) => {
  const { messageId } = await params;
  const idNum = Number(messageId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID de message invalide' }, { status: 400 });
  }

  const result = await deleteMessage(idNum);
  return NextResponse.json(result);
});
