// app/admin/achievements/[id]/edit/page.tsx
"use client";

import { useParams } from "next/navigation";
import { AchievementForm } from "@/components/achievements/form";

export default function EditAchievementPage() {
  const { archiveId } = useParams();

  return (
    <div className="mx-auto w-full max-w-5xl">
      <AchievementForm achievementId={parseInt(archiveId as string)} />
    </div>
  );
}