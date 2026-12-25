import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ArticleList } from "@/components/pages/articles/components/article-list";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import type { Article } from "@/types";

export function LatestArticlesSection({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;

  return (
    <section className="container mx-auto space-y-8 px-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Typography variant="h2" weight="bold">
          Dernières <span className="text-primary">actualités</span>
        </Typography>
        <Button variant="outline" asChild>
          <Link href="/articles">
            Toutes les actualités
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <ArticleList articles={articles} titleAs="h3" />
    </section>
  );
}
