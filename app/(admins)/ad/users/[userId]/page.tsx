"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bookmark, Eye, Heart, MessageSquare, Share2, UserPlus, UserX, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { changeUserRole, getUserDetails, setUserActive, type UserActivity, type UserDetails } from "@/actions/users";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { USER_ROLES, type UserRole } from "@/lib/user-roles";
import { formatUserRole } from "@/utils/format-labels";

const ACTIVITY: Record<UserActivity["kind"], { label: string; icon: LucideIcon }> = {
  like: { label: "A aimé", icon: Heart },
  follow: { label: "Suit", icon: UserPlus },
  bookmark: { label: "A enregistré", icon: Bookmark },
  view: { label: "A regardé", icon: Eye },
  share: { label: "A partagé", icon: Share2 },
  comment: { label: "A commenté", icon: MessageSquare },
};

const ENTITIES: Record<string, { label: string; path?: string }> = {
  fighter: { label: "Lutteur", path: "/ad/fighters" },
  region: { label: "Région", path: "/ad/regions" },
  article: { label: "Article", path: "/ad/articles" },
  video: { label: "Vidéo", path: "/ad/videos" },
  match: { label: "Combat", path: "/ad/matches" },
};

const formatDate = (value?: string | Date | null) =>
  value ? new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : null;
const formatDateTime = (value?: string | Date | null) =>
  value ? new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : null;

export default function UserDetailsPage() {
  const id = Number(useParams<{ userId: string }>().userId);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["user-details", id],
    queryFn: () => getUserDetails(id),
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 md:space-y-6">
      <Button variant="ghost" size="sm" className="-ml-2" asChild>
        <Link href="/ad/users">
          <ArrowLeft aria-hidden />
          Tous les utilisateurs
        </Link>
      </Button>
      {isPending ? (
        <DetailsSkeleton />
      ) : isError ? (
        <Message title="Le compte n'a pas pu être chargé">
          <Button variant="outline" onClick={() => refetch()}>
            Réessayer
          </Button>
        </Message>
      ) : data ? (
        <Details details={data} />
      ) : (
        <Message title="Utilisateur introuvable" description="Ce compte n'existe pas ou a été supprimé." />
      )}
    </div>
  );
}

function Details({ details: { user, counts, activity, isSelf } }: { details: UserDetails }) {
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");
  const name = fullName || user.username;
  const rows: [string, ReactNode][] = [
    ["E-mail", <a key="email" href={`mailto:${user.email}`} className="hover:underline">{user.email}</a>],
    ["Téléphone", user.phone_number],
    ["Pays", user.country],
    ["Inscription", formatDate(user.created_at)],
    ["Dernière connexion", formatDateTime(user.last_login) ?? "Jamais"],
    ["À propos", user.bio],
  ];
  const stats = [
    ["Mentions J'aime", counts.likes],
    ["Abonnements", counts.follows],
    ["Commentaires", counts.comments],
    ["Articles écrits", counts.articles],
  ] as const;

  return (
    <>
      <header className="flex flex-col items-center gap-4 rounded-xl border bg-card p-4 text-center sm:flex-row sm:p-6 sm:text-left">
        <Avatar className="size-20">
          <AvatarImage src={user.profile_picture || undefined} alt="" className="object-cover" />
          <AvatarFallback className="bg-primary/10 text-2xl font-semibold text-primary">
            {name.replace(/^@/, "").charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 max-w-full flex-1 space-y-2">
          <div>
            <h1 className="break-words text-xl font-bold sm:text-2xl">{name}</h1>
            {fullName && <p className="truncate text-sm text-muted-foreground">@{user.username.replace(/^@/, "")}</p>}
          </div>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <Badge variant="secondary">{formatUserRole(user.role)}</Badge>
            <Badge variant={user.is_active ? "default" : "destructive"}>{user.is_active ? "Actif" : "Désactivé"}</Badge>
            <Badge variant="outline">{user.is_verified ? "E-mail vérifié" : "E-mail non vérifié"}</Badge>
          </div>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end rounded-xl border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold">{value.toLocaleString("fr-FR")}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-4 md:gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informations</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              {rows
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:gap-4">
                    <dt className="text-sm text-muted-foreground sm:w-40 sm:shrink-0">{label}</dt>
                    <dd className="min-w-0 whitespace-pre-line break-words text-sm">{value}</dd>
                  </div>
                ))}
            </dl>
          </CardContent>
        </Card>
        <Access key={`${user.role}-${user.is_active}`} user={user} name={name} isSelf={isSelf} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activité récente</CardTitle>
          <CardDescription>Les 20 dernières actions publiques. Les messages privés ne sont pas affichés.</CardDescription>
        </CardHeader>
        <CardContent>
          {activity.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aucune activité pour le moment.</p>
          ) : (
            <ul className="divide-y">
              {activity.map((item, index) => (
                <ActivityRow key={index} item={item} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function ActivityRow({ item }: { item: UserActivity }) {
  const { label, icon: Icon } = ACTIVITY[item.kind] ?? { label: item.kind, icon: Eye };
  const entity = ENTITIES[item.entity_type ?? ""];
  const title = item.title || (entity ? `${entity.label} n° ${item.entity_id}` : "un élément supprimé");
  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="break-words">
          {label}{" "}
          {entity?.path ? (
            <Link href={`${entity.path}/${item.entity_id}`} className="font-medium hover:underline">
              {title}
            </Link>
          ) : (
            <span className="font-medium">{title}</span>
          )}
        </p>
        {item.content && <p className="mt-1 break-words text-muted-foreground">« {item.content} »</p>}
        <p className="mt-0.5 text-xs text-muted-foreground">
          {[entity?.label, formatDateTime(item.created_at)].filter(Boolean).join(" · ")}
        </p>
      </div>
    </li>
  );
}

type Change = { kind: "role"; role: UserRole } | { kind: "active"; active: boolean };

function Access({ user, name, isSelf }: { user: UserDetails["user"]; name: string; isSelf: boolean }) {
  const queryClient = useQueryClient();
  const [role, setRole] = useState<UserRole>(user.role);
  const [change, setChange] = useState<Change | null>(null);
  const [saving, setSaving] = useState(false);

  const apply = async (next: Change) => {
    setSaving(true);
    try {
      const result =
        next.kind === "role" ? await changeUserRole(user.id, next.role) : await setUserActive(user.id, next.active);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(next.kind === "role" ? "Rôle modifié" : next.active ? "Compte réactivé" : "Compte désactivé");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["user-details", user.id] }),
        queryClient.invalidateQueries({ queryKey: ["entities", "users"] }),
        queryClient.invalidateQueries({ queryKey: ["user-stats"] }),
      ]);
    } catch {
      toast.error("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setSaving(false);
      setChange(null);
    }
  };

  const wording = change && describeChange(change, name);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Accès</CardTitle>
        <CardDescription>
          {isSelf
            ? "C'est votre compte : un autre administrateur doit intervenir pour modifier votre accès."
            : "Un changement est pris en compte en moins d'une minute."}
        </CardDescription>
      </CardHeader>
      {!isSelf && (
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="user-role">Rôle</Label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Select value={role} onValueChange={(value) => setRole(value as UserRole)} disabled={saving}>
                <SelectTrigger id="user-role" className="w-full min-w-0 sm:flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {USER_ROLES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {formatUserRole(value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button disabled={saving || role === user.role} onClick={() => setChange({ kind: "role", role })}>
                Changer le rôle
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {user.is_active ? "Le compte peut se connecter." : "Le compte ne peut plus se connecter."}
            </p>
            <Button
              variant={user.is_active ? "destructive" : "outline"}
              disabled={saving}
              onClick={() => setChange({ kind: "active", active: !user.is_active })}
            >
              {user.is_active ? "Désactiver" : "Réactiver"}
            </Button>
          </div>
        </CardContent>
      )}

      <AlertDialog open={change !== null} onOpenChange={(open) => !open && !saving && setChange(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{wording?.title}</AlertDialogTitle>
            <AlertDialogDescription>{wording?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                if (change) void apply(change);
              }}
            >
              {saving ? "Enregistrement…" : "Confirmer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function describeChange(change: Change, name: string): { title: string; description: string } {
  if (change.kind === "role") {
    return {
      title: `Donner le rôle « ${formatUserRole(change.role)} » à ${name} ?`,
      description:
        change.role === "admin"
          ? "Un administrateur peut tout modifier, y compris les comptes et la base de données."
          : change.role === "user"
            ? "Ce compte n'aura plus accès à l'administration."
            : "Ce compte aura accès à l'administration.",
    };
  }
  return change.active
    ? { title: `Réactiver le compte de ${name} ?`, description: "Cette personne pourra de nouveau se connecter." }
    : {
        title: `Désactiver le compte de ${name} ?`,
        description: "Cette personne ne pourra plus se connecter. Ses données sont conservées et le compte peut être réactivé.",
      };
}

function Message({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UserX aria-hidden />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  );
}

function DetailsSkeleton() {
  return (
    <div className="space-y-4 md:space-y-6" aria-busy="true" aria-label="Chargement du compte">
      <Skeleton className="h-32 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </div>
  );
}
