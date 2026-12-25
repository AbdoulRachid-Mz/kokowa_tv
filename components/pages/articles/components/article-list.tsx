import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/lib/site";
import type { Article } from "@/types";
import { formatArticleType } from "@/utils/format-labels";

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Africa/Niamey" });

/** Grille d'articles, partagée par l'accueil et la page Actualités. */
export function ArticleList({ articles, titleAs: Title = "h2" }: { articles: Article[]; titleAs?: "h2" | "h3" }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => {
        const date = article.published_at || article.created_at;
        const details = [article.type && formatArticleType(article.type), date && formatDate(date)];
        return (
          <li key={article.id}>
            <Link
              href={`/articles/${encodeURIComponent(article.slug)}`}
              className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <div className="relative aspect-video bg-muted">
                <Image
                  src={article.featured_image || SITE.defaultCover}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="text-xs text-muted-foreground">{details.filter(Boolean).join(" · ")}</p>
                <Title className="line-clamp-2 font-semibold group-hover:text-primary">{article.title}</Title>
                {article.excerpt && (
                  <p className="line-clamp-3 text-sm text-muted-foreground">{article.excerpt}</p>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
