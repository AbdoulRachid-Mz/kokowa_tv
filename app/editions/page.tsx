import { EditionCard } from "@/components/pages/editions/edition-card";
import { EmptyState, PageHeader } from "@/components/pages/shared/page-header";
import { getPublicEditions } from "@/lib/server/public-pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Éditions",
  description: "Les éditions des compétitions de lutte traditionnelle nigérienne : dates, participants et vainqueurs.",
  path: "/editions",
});

export const revalidate = 60;

export default async function EditionsPage() {
  const editions = await getPublicEditions();
  const sections = [
    { id: "en-cours", title: "En ce moment", timelines: ["live", "ongoing"] },
    { id: "a-venir", title: "À venir", timelines: ["upcoming", "unknown"] },
    { id: "terminees", title: "Terminées", timelines: ["finished"] },
  ]
    .map((section) => ({
      ...section,
      editions: editions.filter((edition) => section.timelines.includes(edition.timeline)),
    }))
    .filter((section) => section.editions.length > 0);

  return (
    <div className="space-y-10">
      <PageHeader title="Éditions" description="Dates, participants et vainqueurs de chaque édition." />

      {sections.length === 0 && <EmptyState>Aucune édition à afficher pour le moment.</EmptyState>}

      {sections.map((section) => (
        <section key={section.id} aria-labelledby={section.id} className="space-y-4">
          <h2 id={section.id} className="text-lg font-semibold sm:text-xl">
            {section.title}
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {section.editions.map((edition) => (
              <li key={edition.id}>
                <EditionCard edition={edition} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
