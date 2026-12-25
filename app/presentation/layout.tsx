import type { Metadata } from "next";
import { PresentationSidebar } from "@/components/presentation/sidebar";

export const metadata: Metadata = {
  title: "Dossier de Présentation",
  description:
    "Kokowa TV — Présentation institutionnelle, technique, économique et stratégique complète de la plateforme officielle de lutte traditionnelle nigérienne.",
};

export default function PresentationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-8">
      {/* Sommaire : suit le défilement sous l'en-tête du site */}
      <div className="sticky top-20 hidden h-[calc(100dvh-6rem)] w-72 shrink-0 lg:block">
        <PresentationSidebar className="h-full overflow-hidden rounded-xl border" />
      </div>

      {/* Contenu principal */}
      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-4xl py-4">
          {children}
        </div>
      </div>
    </div>
  );
}
