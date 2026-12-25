"use client";

import "./globals.css";
import { ErrorPage, type ErrorPageProps } from "@/components/layout/error-page";

// Dernier recours, quand le layout principal lui-même échoue : il fournit donc <html> et <body>.
export default function GlobalError(props: ErrorPageProps) {
  return (
    <html lang="fr">
      <body className="font-sans antialiased">
        <title>Erreur | Kokowa TV</title>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
