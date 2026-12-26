"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Heart, Pencil } from "lucide-react";
import { getMyFavorites, type Favorite } from "@/actions/profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthContext } from "@/contexts/auth-context";
import type { UserDocument } from "@/types/user";
import { formatUserRole } from "@/utils/format-labels";

const FAVORITE_LABELS: Record<Favorite["type"], string> = {
  fighter: "Lutteur",
  region: "Région",
  article: "Actualité",
  match: "Combat",
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export default function ProfilePage() {
  const { userDocument: profile, loading } = useAuthContext();

  if (loading) return <ProfileSkeleton />;
  if (!profile) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle><h1>Connectez-vous pour voir votre profil</h1></EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/auth/sign-in?redirect=/profile">Se connecter</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(" ");
  const name = fullName || profile.username;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-center gap-4">
        <Avatar className="size-16 sm:size-20">
          <AvatarImage src={profile.profile_picture || undefined} alt="" className="object-cover" />
          <AvatarFallback className="bg-primary/10 text-xl font-semibold text-primary">
            {name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-xl font-bold sm:text-3xl">{name}</h1>
          {fullName && <p className="truncate text-muted-foreground">@{profile.username.replace(/^@/, "")}</p>}
        </div>
        <Button variant="outline" asChild>
          <Link href="/profile/edit">
            <Pencil aria-hidden />
            Modifier
          </Link>
        </Button>
      </header>

      <Tabs defaultValue="favoris" className="space-y-4">
        <TabsList>
          <TabsTrigger value="favoris">Mes favoris</TabsTrigger>
          <TabsTrigger value="informations">Informations</TabsTrigger>
        </TabsList>
        <TabsContent value="favoris">
          <Favorites userId={profile.auth_id} />
        </TabsContent>
        <TabsContent value="informations">
          <Informations profile={profile} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Favorites({ userId }: { userId: string }) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["my-favorites", userId],
    queryFn: () => getMyFavorites(),
  });

  if (isPending) {
    return (
      <div className="grid gap-3 sm:grid-cols-2" aria-hidden>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-18 rounded-xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Vos favoris n'ont pas pu être chargés</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => refetch()}>
            Réessayer
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (data.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Heart aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Aucun favori pour le moment</EmptyTitle>
          <EmptyDescription>Aimez ou suivez un lutteur, un combat ou une région pour les retrouver ici.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/fighters">Découvrir les lutteurs</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {data.map((favorite) => (
        <li key={`${favorite.type}-${favorite.id}`}>
          <Link
            href={favorite.href}
            className="flex items-center gap-3 rounded-xl border bg-card p-3 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Avatar className="size-12 rounded-lg">
              <AvatarImage src={favorite.image || undefined} alt="" className="object-cover" />
              <AvatarFallback className="rounded-lg bg-primary/10 text-primary">
                {favorite.title.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0">
              <span className="block truncate font-medium">{favorite.title}</span>
              <span className="text-sm text-muted-foreground">{FAVORITE_LABELS[favorite.type]}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Informations({ profile }: { profile: UserDocument }) {
  const rows: [string, React.ReactNode][] = [
    ["Nom d'utilisateur", profile.username],
    ["E-mail", profile.email],
    ["Téléphone", profile.phone_number],
    ["À propos", profile.bio],
    ["Rôle", profile.role === "user" ? null : <Badge variant="secondary">{formatUserRole(profile.role)}</Badge>],
    ["Membre depuis le", formatDate(profile.created_at)],
  ];

  return (
    <dl className="divide-y rounded-xl border bg-card px-4">
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-4">
            <dt className="text-sm text-muted-foreground sm:w-48 sm:shrink-0">{label}</dt>
            <dd className="min-w-0 whitespace-pre-line break-words">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-6" aria-busy="true" aria-label="Chargement du profil">
      <div className="flex items-center gap-4">
        <Skeleton className="size-16 rounded-full sm:size-20" />
        <Skeleton className="h-8 w-48" />
      </div>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-48 rounded-xl" />
    </div>
  );
}
