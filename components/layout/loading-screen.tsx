import { Loader2 } from "lucide-react";

export function LoadingScreen() {
  return (
    <div role="status" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-muted-foreground">
      <Loader2 className="size-10 animate-spin text-primary" aria-hidden />
      <p className="text-sm font-medium">Chargement…</p>
    </div>
  );
}
