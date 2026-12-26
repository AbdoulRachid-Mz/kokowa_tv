import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { getSitemapEntries } from "@/lib/server/public-pages";

export const revalidate = 3600;

const PAGES = [
  "/", "/matches", "/fighters", "/regions", "/competitions", "/editions", "/articles",
  "/privacy", "/terms", "/suppression-compte",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getSitemapEntries();
  return [
    ...PAGES.map((path) => ({ url: absoluteUrl(path) })),
    ...entries.map(({ section, key, updatedAt }) => ({
      url: absoluteUrl(`/${section}/${encodeURIComponent(key)}`),
      lastModified: updatedAt ?? undefined,
    })),
  ];
}
