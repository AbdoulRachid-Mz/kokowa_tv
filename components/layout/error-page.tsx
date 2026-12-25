"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPage } from "./status-page";

export interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

export function ErrorPage({ error, retry, homeUrl = "/" }: ErrorPageProps & { homeUrl?: string }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      icon={TriangleAlert}
      title="Une erreur est survenue"
      message="La page n'a pas pu s'afficher. Réessayez : si le problème continue, revenez dans quelques minutes."
    >
      <Button onClick={() => retry()}><RotateCcw /> Réessayer</Button>
      <Button variant="outline" asChild><Link href={homeUrl}>Retour à l&apos;accueil</Link></Button>
    </StatusPage>
  );
}
