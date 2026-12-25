"use client";

import Link from "next/link";
import { LogOut, Shield, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthContext } from "@/contexts/auth-context";
import { formatUserRole } from "@/utils/format-labels";

/** Compte de l'utilisateur connecté, partagé par le site et l'administration. */
export function UserMenu({ showAdminLink = true }: { showAdminLink?: boolean }) {
  const { user, userDocument, isAdmin, isEditor, isModerator, isFighterManager, signOut } = useAuthContext();
  if (!user) return null;

  const name = user.displayName || userDocument?.username || user.email || "Utilisateur";
  const isStaff = isAdmin || isEditor || isModerator || isFighterManager;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Mon compte">
          <Avatar>
            <AvatarImage src={user.photoURL ?? undefined} alt="" />
            <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="truncate text-xs font-normal text-muted-foreground">
            {formatUserRole(userDocument?.role ?? "user")}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile"><User /> Mon profil</Link>
        </DropdownMenuItem>
        {showAdminLink && isStaff && (
          <DropdownMenuItem asChild>
            <Link href="/ad"><Shield /> Administration</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => void signOut()}>
          <LogOut /> Déconnexion
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
