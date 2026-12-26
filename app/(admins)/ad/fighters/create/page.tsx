// import {FighterForm} from "@/components/lutteurs/fighter-form";
import { Region } from "@/types";
import { getRegionById } from "@/actions/regions";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import FighterForm from "@/components/lutteurs/figther-form";


export default async function CreateFighterPage() {

  return (
    <Suspense fallback={<PageSkeleton type="profile" />}>
      <div className="min-h-screen bg-muted py-8">
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
          <FighterForm />
        </div>
      </div>
    </Suspense>
  );
}