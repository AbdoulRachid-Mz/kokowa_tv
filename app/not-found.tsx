import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { StatusPage } from "@/components/layout/status-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page introuvable" };

export default function NotFound() {
  return (
    <StatusPage
      icon={SearchX}
      code="404"
      title="Page introuvable"
      message="La page que vous cherchez n'existe pas ou a été déplacée."
    >
      <Button asChild><Link href="/">Retour à l&apos;accueil</Link></Button>
      <Button variant="outline" asChild><Link href="/matches">Voir les combats</Link></Button>
    </StatusPage>
  );
}
