// app/(admin)/ad/articles/create/page.tsx
import { ArticleForm } from "@/components/articles/article-form";

export default function CreateArticlePage() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <ArticleForm mode="create" />
    </div>
  );
}