import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface StatusPageProps {
  icon: LucideIcon;
  title: string;
  message: string;
  /** Code affiché en petit (404, 403…) */
  code?: string;
  children?: ReactNode;
}

/** Page d'état commune : introuvable, accès refusé, erreur, maintenance. */
export function StatusPage({ icon: Icon, title, message, code, children }: StatusPageProps) {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center px-4 py-12 text-center">
      <div className="mb-6 rounded-full bg-primary/10 p-5 text-primary">
        <Icon className="size-10" aria-hidden />
      </div>
      {code && <p className="mb-2 text-sm font-semibold text-primary">{code}</p>}
      <h1 className="text-balance text-2xl font-bold sm:text-3xl">{title}</h1>
      <p className="mt-3 max-w-md text-pretty text-muted-foreground">{message}</p>
      {children && <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
