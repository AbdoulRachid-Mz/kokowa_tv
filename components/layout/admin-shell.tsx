"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { adminNavigation, findActiveItem } from "@/lib/routes/navigation";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";
import { UserMenu } from "./user-menu";

const allItems = adminNavigation.flatMap((group) => group.items);

function AdminSidebar({ isAdmin, activeUrl }: { isAdmin: boolean; activeUrl?: string }) {
  const { setOpenMobile } = useSidebar();
  const closeOnMobile = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b px-3 group-data-[collapsible=icon]:px-0">
        <Brand
          href="/ad"
          onClick={closeOnMobile}
          className="group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:[&>span:first-child]:w-9 group-data-[collapsible=icon]:[&>span:last-child]:hidden"
        />
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Administration">
          {adminNavigation.map((group) => {
            const items = group.items.filter((item) => isAdmin || !item.adminOnly);
            return (
              <SidebarGroup key={group.title} className="py-1">
                <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {items.map(({ title, url, icon: Icon }) => {
                      const isActive = url === activeUrl;
                      return (
                        <SidebarMenuItem key={url}>
                          <SidebarMenuButton
                            asChild
                            isActive={isActive}
                            tooltip={title}
                            className={cn(
                              "h-10 border-y-2 border-transparent py-0 group-data-[collapsible=icon]:px-0.5! group-data-[collapsible=icon]:py-0!",
                              "data-[active=true]:border-t-primary data-[active=true]:border-b-green-500 data-[active=true]:bg-secondary data-[active=true]:font-semibold data-[active=true]:text-primary data-[active=true]:shadow-sm",
                            )}
                          >
                            <Link href={url} onClick={closeOnMobile} aria-current={isActive ? "page" : undefined}>
                              <span
                                className={cn(
                                  "flex size-7 shrink-0 items-center justify-center rounded-md",
                                  isActive && "bg-primary text-primary-foreground",
                                )}
                              >
                                <Icon className="size-4" aria-hidden />
                              </span>
                              <span>{title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            );
          })}
        </nav>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}

/** Habillage de l'administration : menu latéral (tiroir sur mobile) et barre du haut. */
export function AdminShell({ isAdmin, children }: { isAdmin: boolean; children: ReactNode }) {
  const activeItem = findActiveItem(allItems, usePathname());

  return (
    <SidebarProvider>
      <AdminSidebar isAdmin={isAdmin} activeUrl={activeItem?.url} />
      {/* min-w-0 : un tableau large défile dans son cadre au lieu d'élargir la page */}
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-background/95 px-3 backdrop-blur sm:px-6">
          <SidebarTrigger className="size-9" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{activeItem?.title ?? "Administration"}</p>
            {activeItem?.description && (
              <p className="hidden truncate text-xs text-muted-foreground sm:block">{activeItem.description}</p>
            )}
          </div>
          <Button variant="ghost" size="icon" asChild>
            <Link href="/" aria-label="Voir le site" title="Voir le site"><ExternalLink className="size-4" /></Link>
          </Button>
          <ThemeToggle />
          <UserMenu showAdminLink={false} />
        </header>
        <div className="min-w-0 flex-1 space-y-4 p-3 sm:p-6 md:space-y-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
