import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

// `/api` reste ouvert (sauf l'application mobile) : plusieurs pages publiques y lisent
// leurs données, et Google en a besoin pour les afficher.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/ad$", "/ad/", "/api/mobile/"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
