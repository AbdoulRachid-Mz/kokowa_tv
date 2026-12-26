import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/layout/brand";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Skeleton } from "@/components/ui/skeleton";

/** Cadre commun des pages de connexion : logo, thème et carte centrée. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/40">
      <header className="flex items-center justify-between px-4 py-4 sm:px-6">
        <Brand />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-4">
        <div className="w-full max-w-md space-y-6 rounded-xl border bg-card p-5 text-card-foreground shadow-sm sm:p-8">
          {/* Les formulaires lisent l'adresse de la page : Next demande un Suspense autour */}
          <Suspense fallback={<Skeleton className="h-96 w-full" />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}
