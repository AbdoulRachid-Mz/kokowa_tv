"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuthContext } from "@/contexts/auth-context";
import { findActiveItem, siteNavigation } from "@/lib/routes/navigation";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";
import { UserMenu } from "./user-menu";

export function Header() {
  const pathname = usePathname();
  const { user, loading } = useAuthContext();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const activeUrl = findActiveItem(siteNavigation, pathname)?.url;
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto flex h-16 items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-1">
          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Ouvrir le menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 gap-0">
              <SheetHeader className="border-b">
                <SheetTitle><Brand onClick={closeMenu} /></SheetTitle>
                <SheetDescription className="sr-only">Menu principal du site</SheetDescription>
              </SheetHeader>
              <nav aria-label="Menu principal" className="flex-1 overflow-y-auto p-3">
                <ul className="space-y-1">
                  {siteNavigation.map(({ title, url, icon: Icon }) => (
                    <li key={url}>
                      <Link
                        href={url}
                        onClick={closeMenu}
                        aria-current={activeUrl === url ? "page" : undefined}
                        className={cn(
                          "flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent",
                          activeUrl === url && "bg-primary/10 text-primary",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden />
                        {title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              {!loading && !user && (
                <div className="grid gap-2 border-t p-4">
                  <Button asChild><Link href="/auth/sign-in" onClick={closeMenu}>Connexion</Link></Button>
                  <Button variant="outline" asChild><Link href="/auth/sign-up" onClick={closeMenu}>Inscription</Link></Button>
                </div>
              )}
            </SheetContent>
          </Sheet>
          <Brand />
        </div>

        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {siteNavigation.map(({ title, url }) => (
              <li key={url}>
                <Link
                  href={url}
                  aria-current={activeUrl === url ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    activeUrl === url && "bg-primary/10 text-primary hover:text-primary",
                  )}
                >
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          {loading ? (
            // Session pas encore connue : ne pas proposer « Connexion » à un utilisateur connecté
            <div className="size-9 animate-pulse rounded-full bg-muted" aria-hidden />
          ) : user ? (
            <UserMenu />
          ) : (
            <>
              <Button size="sm" variant="ghost" className="hidden sm:inline-flex" asChild>
                <Link href="/auth/sign-in">Connexion</Link>
              </Button>
              <Button size="sm" className="hidden sm:inline-flex" asChild>
                <Link href="/auth/sign-up">Inscription</Link>
              </Button>
              <Button size="sm" className="sm:hidden" asChild>
                <Link href="/auth/sign-in">Connexion</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
