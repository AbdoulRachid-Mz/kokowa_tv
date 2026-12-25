"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminShell } from "@/components/layout/admin-shell";
import { EntityDeleteProvider } from "@/components/shared/entity-delete-provider";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAuthContext } from "@/contexts/auth-context";
import { signInUrl } from "@/lib/safe-redirect";

// Confort d'affichage seulement : chaque action et chaque route API vérifie les droits côté serveur.
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin, isEditor, isModerator, isFighterManager } = useAuthContext();
  const pathname = usePathname();
  const router = useRouter();
  const isStaff = isAdmin || isEditor || isModerator || isFighterManager;

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(signInUrl(pathname));
    else if (!isStaff) router.replace("/unauthorized");
  }, [user, loading, isStaff, pathname, router]);

  if (loading || !isStaff) return <PageSkeleton type="dashboard" />;

  return (
    <AdminShell isAdmin={isAdmin}>
      <EntityDeleteProvider>{children}</EntityDeleteProvider>
    </AdminShell>
  );
}
