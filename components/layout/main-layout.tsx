"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuthContext } from "@/contexts/auth-context";
import { useMaintenanceMode } from "@/hooks/use-maintenance-mode";
import { getPageShell, needsSession } from "@/lib/routes/config";
import { Footer } from "./footer";
import { Header } from "./header";
import { LoadingScreen } from "./loading-screen";
import { MaintenanceMode } from "./maintenance-mode";

export function MainLayout({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <PageFrame>{children}</PageFrame>
      <Toaster />
    </TooltipProvider>
  );
}

function PageFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { loading } = useAuthContext();
  const isMaintenanceMode = useMaintenanceMode();

  // Connexion et administration restent ouvertes pendant une maintenance :
  // sans elles, personne ne pourrait la désactiver.
  if (getPageShell(pathname) === "bare") return children;
  if (isMaintenanceMode) return <MaintenanceMode />;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Aller au contenu
      </a>
      <Header />
      <main id="contenu" tabIndex={-1} className="container mx-auto w-full flex-1 px-4 py-6 outline-none">
        {/* Une page publique s'affiche tout de suite ; seul le profil attend la session */}
        {needsSession(pathname) && loading ? <LoadingScreen /> : children}
      </main>
      <Footer />
    </div>
  );
}
