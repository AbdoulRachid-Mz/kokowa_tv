/** Données structurées lues par les moteurs de recherche ; rien ne s'affiche. */
export function JsonLd({ items }: { items: Record<string, unknown>[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": items });
  // « < » est échappé : un texte saisi en base ne peut pas fermer la balise
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />;
}
