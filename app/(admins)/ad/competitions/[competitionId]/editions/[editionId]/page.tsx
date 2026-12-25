import { redirect } from "next/navigation";

// Ancienne copie incomplète de la page d'édition : une seule page de gestion désormais.
export default async function Page({ params }: { params: Promise<{ editionId: string }> }) {
  const { editionId } = await params;
  redirect(`/ad/editions/${encodeURIComponent(editionId)}`);
}
