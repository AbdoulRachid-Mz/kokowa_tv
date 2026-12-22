import { DeleteButton } from "@/components/shared/delete-button";
import EditionForm from '@/components/editions/edition-form';

interface Props {
    params: Promise<{ editionId: string }> 
}

export default async function EditEditionPage({ params }: Props) {
  const { editionId } = await params;
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/editions/${editionId}`);
  if (!res.ok) {
    throw new Error('Failed to fetch edition');
  }
  const edition = await res.json();

  return (
    <div className="">
      <div className="mb-4 flex justify-end">
        <DeleteButton
          entityType="edition"
          entityId={Number(editionId)}
          entityName={`Édition ${edition.edition_number} - ${edition.year}`}
          redirectPath={`/ad/competitions/${edition.competition_id}`}
        />
      </div>
      <EditionForm
        competitionId={edition.competition_id}
        edition={edition}
      />
    </div>
  );
}
