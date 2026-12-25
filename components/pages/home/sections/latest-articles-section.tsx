import { ArticleList } from "@/components/pages/articles/components/article-list";
import type { Article } from "@/types";
import { SectionHeading } from "./section-heading";

export function LatestArticlesSection({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;

  return (
    <section aria-labelledby="actualites">
      <SectionHeading id="actualites" title="Actualités" link={{ href: "/articles", label: "Toutes les actualités" }} />
      <ArticleList articles={articles} titleAs="h3" />
    </section>
  );
}
