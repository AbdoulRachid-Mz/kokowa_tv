"use client";

import { ErrorPage, type ErrorPageProps } from "@/components/layout/error-page";

// Placé sous le layout d'administration : le menu reste utilisable après une erreur.
export default function AdminError(props: ErrorPageProps) {
  return <ErrorPage {...props} homeUrl="/ad" />;
}
