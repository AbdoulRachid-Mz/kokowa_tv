import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArticleBody } from "@/components/pages/articles/components/article-body";
import { ArticleList } from "@/components/pages/articles/components/article-list";
import { EntityActions } from "@/components/shared/entity-actions";
import { EntityComments } from "@/components/shared/entity-comments";
import { safeImageSrc } from "@/lib/safe-image-src";
import type { Article } from "@/types";
import { formatArticleType } from "@/utils/format-labels";

interface ArticlePageProps {
  article: Article;
  /** Derniers articles publiés, sans celui-ci */
  others: Article[];
}

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Africa/Niamey" });

export default function ArticlePage({ article, others }: ArticlePageProps) {
  const image = safeImageSrc(article.featured_image, "");
  const author = [article.author?.first_name, article.author?.last_name].filter(Boolean).join(" ");
  const words = article.content.replace(/<[^>]+>/g, " ").split(/\s+/).length;

  return (
    <div className="space-y-12">
      <article className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/articles"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Toutes les actualités
        </Link>

        <header className="space-y-3">
          <p className="text-sm font-medium text-primary">{formatArticleType(article.type)}</p>
          <h1 className="text-balance break-words text-2xl font-extrabold tracking-tight sm:text-4xl">
            {article.title}
          </h1>
          {article.excerpt && <p className="text-pretty text-muted-foreground sm:text-lg">{article.excerpt}</p>}
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {author && <span>Par {author}</span>}
            {article.published_at && <time dateTime={new Date(article.published_at).toISOString()}>{formatDate(article.published_at)}</time>}
            <span>{Math.max(1, Math.round(words / 200))} min de lecture</span>
          </p>
        </header>

        {image && (
          <Image
            src={image}
            alt=""
            width={1200}
            height={675}
            priority
            sizes="(min-width: 768px) 768px, 100vw"
            className="h-auto max-h-[36rem] w-full rounded-2xl bg-muted object-contain"
          />
        )}

        <ArticleBody content={article.content} />

        <EntityActions entityType="article" entityId={article.id} className="border-t pt-6" />
        <EntityComments entityType="article" entityId={article.id} />
      </article>

      {others.length > 0 && (
        <section aria-labelledby="a-lire" className="space-y-4">
          <h2 id="a-lire" className="text-lg font-semibold sm:text-xl">
            À lire aussi
          </h2>
          <ArticleList articles={others} titleAs="h3" />
        </section>
      )}
    </div>
  );
}
