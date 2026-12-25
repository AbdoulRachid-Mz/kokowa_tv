import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getArticleById, updateArticle, deleteArticle, incrementArticleViewCount } from '@/actions/articles';

interface Props {
  params: Promise<{ articleId: string }>
}

export const GET = webRoute("Impossible de charger l'article.", async (request: NextRequest, { params }: Props) => {
  const { articleId } = await params;
  const idNum = Number(articleId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID d\'article invalide' }, { status: 400 });
  }

  const withRelations = request.nextUrl.searchParams.get('with_relations') !== 'false';
  const result = await getArticleById(idNum, { with_relations: withRelations });

  return NextResponse.json(result);
}, { shared: true });

export const PUT = webRoute("Impossible de modifier l'article.", async (request: NextRequest, { params }: Props) => {
  const { articleId } = await params;
  const idNum = Number(articleId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID d\'article invalide' }, { status: 400 });
  }

  const formData = await request.formData();
  const result = await updateArticle(idNum, formData);

  return NextResponse.json(result);
});

export const DELETE = webRoute("Impossible de supprimer l'article.", async (request: NextRequest, { params }: Props) => {
  const { articleId } = await params;
  const idNum = Number(articleId);

  if (isNaN(idNum)) {
    return NextResponse.json({ error: 'ID d\'article invalide' }, { status: 400 });
  }

  const result = await deleteArticle(idNum);
  return NextResponse.json(result);
});
