import { cache } from "react";
import type { Metadata } from "next";
import { after } from "next/server";
import { notFound } from "next/navigation";
import { getArticleBySlug, getArticles, incrementArticleViewCount } from "@/actions/articles";
import ArticlePage from "@/components/pages/articles/article-page";
import { JsonLd } from "@/components/shared/json-ld";
import { safeImageSrc } from "@/lib/safe-image-src";
import { absoluteUrl, breadcrumbs, pageMetadata, publisher, shorten } from "@/lib/seo";
import { SITE } from "@/lib/site";
import type { Article } from "@/types";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** Next transmet l'adresse encodée : un slug avec espaces ou accents doit être décodé. */
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

/** Un article absent ou non publié donne une page 404 ; une panne de la base reste une erreur. */
const loadArticle = cache(async (slug: string): Promise<Article> => {
  let article: Article;
  try {
    article = await getArticleBySlug(decodeSlug(slug));
  } catch (error) {
    if (error instanceof Error && error.message === "Article non trouvé") notFound();
    throw error;
  }
  if (article.status !== "published") notFound();
  return article;
});

const articlePath = ({ slug }: Article) => `/articles/${encodeURIComponent(slug)}`;
const summaryOf = (article: Article) =>
  article.meta_description || article.excerpt || article.content.replace(/<[^>]+>/g, " ");
const authorOf = ({ author }: Article) => [author?.first_name, author?.last_name].filter(Boolean).join(" ");
const isoDate = (date?: string) => (date ? new Date(date).toISOString() : undefined);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const article = await loadArticle((await params).slug);
  const author = authorOf(article);
  return pageMetadata({
    title: article.meta_title || article.title,
    description: summaryOf(article),
    path: articlePath(article),
    image: article.featured_image,
    article: {
      publishedTime: isoDate(article.published_at),
      modifiedTime: isoDate(article.updated_at),
      authors: author ? [author] : undefined,
    },
  });
}

export default async function ArticleDetailPage({ params }: PageProps) {
  const article = await loadArticle((await params).slug);
  const latest = await getArticles({ status: "published", limit: 4, with_author: false, with_media: false });
  const author = authorOf(article);

  after(() => incrementArticleViewCount(article.id));

  return (
    <>
      <JsonLd
        items={[
          breadcrumbs({ name: "Actualités", path: "/articles" }, { name: article.title, path: articlePath(article) }),
          {
            "@type": "NewsArticle",
            headline: shorten(article.title, 110),
            description: shorten(summaryOf(article)),
            image: absoluteUrl(safeImageSrc(article.featured_image, SITE.shareImage)),
            datePublished: isoDate(article.published_at),
            dateModified: isoDate(article.updated_at),
            author: author ? { "@type": "Person", name: author } : publisher,
            publisher,
            mainEntityOfPage: absoluteUrl(articlePath(article)),
          },
        ]}
      />
      <ArticlePage article={article} others={latest.data.filter(({ id }) => id !== article.id).slice(0, 3)} />
    </>
  );
}
