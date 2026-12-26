import CompetitionForm from "@/components/competitions/competition-form-2";


export default function CreateCompetitionPage() {
  return (
    <div className="">
      <div className="mx-auto w-full max-w-5xl">
        <CompetitionForm  withEdition={false} />
      </div>
    </div>
  );
}