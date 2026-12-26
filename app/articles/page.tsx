import { getArticles } from "@/actions/articles";
import { ArticleList } from "@/components/pages/articles/components/article-list";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Actualités",
  description: "Les actualités de la lutte traditionnelle nigérienne : annonces, résumés et interviews.",
  path: "/articles",
});

export const dynamic = "force-dynamic";

export default async function ArticlesPage() {
  const { data: articles } = await getArticles({
    status: "published",
    limit: 30,
    with_author: false,
    with_media: false,
  });

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Actualités</h1>
        <p className="text-muted-foreground">Annonces, résumés et interviews de la lutte traditionnelle.</p>
      </header>

      {articles.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          Aucun article publié pour le moment.
        </p>
      ) : (
        <ArticleList articles={articles} />
      )}
    </div>
  );
}
