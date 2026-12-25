import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SITE } from "@/lib/site";

export function CtaSection() {
  return (
    <section
      aria-labelledby="application"
      className="flex flex-col gap-6 rounded-2xl border border-primary/20 bg-primary/10 p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="max-w-xl">
        <h2 id="application" className="text-balance text-xl font-bold tracking-tight sm:text-3xl">
          Emportez l'arène avec vous
        </h2>
        <p className="mt-2 text-muted-foreground">
          Avec un compte, suivez vos lutteurs et vos combats préférés, sur le site comme dans l'application.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" asChild>
          <a href={SITE.playStoreUrl} target="_blank" rel="noopener noreferrer">
            Installer l'application
          </a>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/auth/sign-up">Créer un compte</Link>
        </Button>
      </div>
    </section>
  );
}
