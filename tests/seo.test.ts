import { describe, expect, test } from "bun:test";
import robots from "@/app/robots";
import { absoluteUrl, breadcrumbs, pageMetadata, shorten } from "@/lib/seo";
import { SITE } from "@/lib/site";

describe("référencement", () => {
  test("la description est coupée au dernier mot entier", () => {
    const text = shorten("lutte ".repeat(60));
    expect(text.length).toBeLessThanOrEqual(160);
    expect(text.endsWith("lutte…")).toBe(true);
    expect(shorten("  deux\n mots ")).toBe("deux mots");
  });

  test("sans image valable, la page utilise l'aperçu du site", () => {
    const base = { title: "Titre", description: "Texte", path: "/x" };
    for (const image of [undefined, null, "", "photo.jpg"]) {
      const { openGraph } = pageMetadata({ ...base, image });
      expect((openGraph?.images as { url: string }[])[0].url).toBe(SITE.shareImage);
    }
    const { openGraph, alternates } = pageMetadata({ ...base, image: "https://exemple.com/a.jpg\n" });
    expect((openGraph?.images as { url: string }[])[0].url).toBe("https://exemple.com/a.jpg");
    expect(alternates?.canonical).toBe("/x");
  });

  test("le fil d'Ariane commence par l'accueil et donne des adresses complètes", () => {
    const { itemListElement } = breadcrumbs({ name: "Lutteurs", path: "/fighters" });
    expect(itemListElement.map(({ item }) => item)).toEqual([absoluteUrl("/"), `${SITE.url}/fighters`]);
  });

  test("l'administration est fermée aux robots, pas les données des pages publiques", () => {
    const { rules, sitemap } = robots();
    expect((rules as { disallow: string[] }).disallow).toEqual(["/ad$", "/ad/", "/api/mobile/"]);
    expect(sitemap).toBe(`${SITE.url}/sitemap.xml`);
  });
});
