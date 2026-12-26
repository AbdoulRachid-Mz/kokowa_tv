// lib/seo.ts
// Titre, description, adresse officielle et aperçu de partage d'une page publique.
import type { Metadata } from "next";
import { safeImageSrc } from "@/lib/safe-image-src";
import { SITE } from "@/lib/site";

export const absoluteUrl = (path: string) => new URL(path, SITE.url).toString();

/** Coupe au dernier mot entier : Google n'affiche qu'environ 160 caractères. */
export function shorten(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

interface PageMetadata {
  title: string;
  description: string;
  /** Adresse officielle de la page, sans filtre ni paramètre */
  path: string;
  image?: string | null;
  /** Une photo en hauteur (portrait) s'affiche en vignette plutôt qu'en bandeau */
  portrait?: boolean;
  article?: { publishedTime?: string; modifiedTime?: string; authors?: string[] };
}

export function pageMetadata({ title, description, path, image, portrait, article }: PageMetadata): Metadata {
  const summary = shorten(description);
  const src = safeImageSrc(image, "");
  const images = src
    ? [{ url: src, alt: title }]
    : [{ url: SITE.shareImage, width: 1200, height: 630, alt: `${SITE.name}, la lutte traditionnelle du Niger` }];
  const shared = { title, description: summary, images };

  return {
    title,
    description: summary,
    alternates: { canonical: path },
    openGraph: {
      ...shared,
      url: path,
      siteName: SITE.name,
      locale: "fr_FR",
      ...(article ? { type: "article" as const, ...article } : { type: "website" as const }),
    },
    twitter: { ...shared, card: src && portrait ? "summary" : "summary_large_image" },
  };
}

/** Fil d'Ariane pour les moteurs de recherche. */
export function breadcrumbs(...items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Accueil", path: "/" }, ...items].map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}

export const publisher = {
  "@type": "Organization",
  name: SITE.name,
  url: SITE.url,
  logo: absoluteUrl("/icons/app-512.png"),
};
