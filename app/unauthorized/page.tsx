import type { Metadata } from "next";
import Link from "next/link";
import { ShieldX } from "lucide-react";
import { StatusPage } from "@/components/layout/status-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Accès refusé", robots: { index: false } };

export default function UnauthorizedPage() {
  return (
    <StatusPage
      icon={ShieldX}
      code="403"
      title="Accès refusé"
      message="Votre compte n'a pas les droits nécessaires pour ouvrir cette page."
    >
      <Button asChild><Link href="/">Retour à l&apos;accueil</Link></Button>
    </StatusPage>
  );
}
