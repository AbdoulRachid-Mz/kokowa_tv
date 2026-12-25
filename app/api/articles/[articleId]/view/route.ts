import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { incrementArticleViewCount } from '@/actions/articles';

interface Props {
  params: Promise<{ articleId: string }>
}

export const PATCH = webRoute("Impossible de modifier l'article.", async (request: NextRequest, { params }: Props) => {
  const { articleId } = await params;
  const idNum = Number(articleId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID d\'article invalide' }, { status: 400 });
  }

  const result = await incrementArticleViewCount(idNum);
  return NextResponse.json(result);
});
