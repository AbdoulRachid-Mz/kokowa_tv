// app/(admin)/ad/articles/[articleId]/edit/page.tsx
"use client";

import { useParams } from "next/navigation";
import { ArticleForm } from "@/components/articles/article-form";

export default function EditArticlePage() {
  const params = useParams();
  const articleId = params?.articleId as string;

  // Vérifier si c'est "create" ou un ID numérique
  if (articleId === "create" || !articleId) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <ArticleForm mode="create" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <ArticleForm mode="edit" articleId={articleId} />
    </div>
  );
}