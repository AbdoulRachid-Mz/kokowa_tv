import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getArticleBySlug } from '@/actions/articles';

interface Props {
  params: Promise<{ slug: string }>
}

export const GET = webRoute("Impossible de charger l'article.", async (request: NextRequest, { params }: Props) => {
  const { slug } = await params;

  if (!slug) {
    return NextResponse.json({ error: 'Slug d\'article requis' }, { status: 400 });
  }

  const withRelations = request.nextUrl.searchParams.get('with_relations') !== 'false';
  const result = await getArticleBySlug(slug, { with_relations: withRelations });

  return NextResponse.json(result);
});
