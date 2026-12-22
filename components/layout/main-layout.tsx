// components/layout/main-layout.tsx
"use client";

import { usePathname } from "next/navigation";
import { ReactNode, useEffect } from "react";
import { useAuthContext } from "@/contexts/auth-context";
import { useAppSettings } from "@/contexts/app-settings-context";
import { Header } from "./header";
import { Footer } from "./footer";
import { MaintenanceMode } from "./maintenance-mode";
import { LoadingScreen } from "./loading-screen";
import {
  canAccessRoute,
  shouldExcludeLayout,
  getLayoutOptions,
  getRouteStyleGroup,
  routeContainsTerm,
  UserRoles,
} from "@/lib/routes/config";
import { useRouter } from "next/navigation";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { motion, AnimatePresence } from "framer-motion";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading: authLoading, userDocument } = useAuthContext();
  const { isMaintenanceMode } = useAppSettings();

  // Préparer l'objet user pour les vérifications de permission
  const userRoles: UserRoles | null = user
    ? {
        isAuthenticated: true,
        role: userDocument?.role,
        isAdmin: userDocument?.role === "admin",
        isEditor: userDocument?.role === "editor",
        isFighterManager: userDocument?.role === "fighter_manager",
        displayName: user.displayName ?? undefined,
        email: user.email ?? undefined,
      }
    : {
        isAuthenticated: false,
        role: undefined,
        isAdmin: false,
        isEditor: false,
        isFighterManager: false,
      };

  // Obtenir le groupe de style de la route
  const styleGroup = getRouteStyleGroup(pathname);

  // Vérifier si c'est une route de création/modification
  const isCrudRoute = routeContainsTerm(pathname, [
    "create",
    "new",
    "edit",
    "update",
    "add",
  ]);

  // Vérifier si le layout doit être exclu
  const excludeLayout = shouldExcludeLayout(pathname) || isCrudRoute;

  // Obtenir les options de layout
  const layoutOptions = getLayoutOptions(pathname);

  // Seules les routes protégées attendent la session : une page publique s'affiche
  // tout de suite (et est rendue par le serveur). Le profil n'est pas protégé par
  // la configuration, mais ses formulaires ont besoin de l'utilisateur dès le montage.
  const isAuthRoute = pathname.startsWith("/auth/");
  const access = canAccessRoute(pathname, userRoles);
  const needsSession =
    !isAuthRoute && (access.requiresAuth || pathname.startsWith("/profile"));
  const redirectPath =
    !isAuthRoute && !authLoading && !access.hasAccess
      ? (access.redirectTo ?? null)
      : null;

  // Effectuer la redirection si nécessaire
  useEffect(() => {
    if (redirectPath) {
      router.push(redirectPath);
    }
  }, [redirectPath, router]);

  // Mode maintenance
  if (isMaintenanceMode && pathname !== "/maintenance") {
    return <MaintenanceMode />;
  }

  // Session en cours de lecture sur une route protégée, ou redirection en cours
  if ((needsSession && authLoading) || redirectPath) {
    return <LoadingScreen />;
  }

  // Si le layout doit être exclu
  if (excludeLayout) {
    return (
      <TooltipProvider>
        {/* Appliquer un style spécifique au groupe si nécessaire */}
        <div className={styleGroup ? `${styleGroup}-layout` : ""}>
          {children}
          <Toaster />
        </div>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen flex flex-col bg-background">
        {/* En-tête */}
        <Header
          showNavigation={layoutOptions.navigation || false}
          user={userRoles}
          sessionLoading={authLoading}
        />

        {/* Contenu principal */}
        {/* initial={false} : le premier affichage est visible sans attendre le JavaScript */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{
              duration: 0.15,
              ease: "easeInOut",
            }}
            className={`flex-1 container mx-auto px-4 py-6 ${
              styleGroup ? `${styleGroup}-content` : ""
            }`}
          >
            {children}
          </motion.main>
        </AnimatePresence>

        {/* Pied de page */}
        {layoutOptions.footer && <Footer />}

        {/* Toaster pour les notifications */}
        <Toaster />
      </div>
    </TooltipProvider>
  );
}
