"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Heart, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuthContext } from "@/contexts/auth-context";
import { fetchJson } from "@/lib/client/fetch-json";
import { signInUrl } from "@/lib/safe-redirect";
import { cn } from "@/lib/utils";
import type { Message } from "@/types";

interface EntityCommentsProps {
  entityType: "article" | "match";
  entityId: number;
}

/** Commentaires publics d'un article ou d'un combat, avec leurs réponses. */
export function EntityComments({ entityType, entityId }: EntityCommentsProps) {
  const { user } = useAuthContext();
  const pathname = usePathname();
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["comments", entityType, entityId],
    queryFn: () =>
      fetchJson<{ data: Message[] }>(
        `/api/messages?${new URLSearchParams({
          entity_type: entityType,
          entity_id: String(entityId),
          message_type: "comment",
          is_deleted: "false",
          with_recipient: "false",
          limit: "100",
        })}`,
      ),
    staleTime: 10_000,
  });

  const comments = data?.data ?? [];
  const ids = new Set(comments.map(({ id }) => id));
  // Une réponse dont le commentaire d'origine a disparu s'affiche au premier niveau
  const threads = comments.filter(({ parent_message_id: parent }) => !parent || !ids.has(parent));
  const repliesTo = (id: number) => comments.filter((comment) => comment.parent_message_id === id).reverse();

  return (
    <section aria-labelledby="commentaires" className="space-y-6">
      <h2 id="commentaires" className="scroll-mt-20 text-lg font-semibold sm:text-xl">
        Commentaires{comments.length > 0 && ` (${comments.length})`}
      </h2>

      {user ? (
        <CommentForm entityType={entityType} entityId={entityId} label="Votre commentaire" />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-5 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-sm text-muted-foreground">Connectez-vous pour participer à la discussion.</p>
          <Button size="sm" asChild>
            <Link href={signInUrl(pathname)}>Se connecter</Link>
          </Button>
        </div>
      )}

      {isPending ? (
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      ) : isError ? (
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground" role="alert">
          Les commentaires n'ont pas pu être chargés.
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Réessayer
          </Button>
        </div>
      ) : threads.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun commentaire pour le moment.</p>
      ) : (
        <ul className="space-y-6">
          {threads.map((comment) => (
            <li key={comment.id} className="space-y-4">
              <Comment
                comment={comment}
                canLike={!!user}
                onReply={user ? () => setReplyTo(replyTo === comment.id ? null : comment.id) : undefined}
                isReplying={replyTo === comment.id}
              />
              {replyTo === comment.id && (
                <CommentForm
                  entityType={entityType}
                  entityId={entityId}
                  parentId={comment.id}
                  label="Votre réponse"
                  onPosted={() => setReplyTo(null)}
                />
              )}
              {repliesTo(comment.id).length > 0 && (
                <ul className="ml-4 space-y-4 border-l pl-4 sm:ml-11">
                  {repliesTo(comment.id).map((reply) => (
                    <li key={reply.id}>
                      <Comment comment={reply} canLike={!!user} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface CommentProps {
  comment: Message;
  canLike: boolean;
  onReply?: () => void;
  isReplying?: boolean;
}

function Comment({ comment, canLike, onReply, isReplying }: CommentProps) {
  const queryClient = useQueryClient();
  const like = useMutation({
    mutationFn: () => fetchJson(`/api/messages/${comment.id}/like`, { method: "PATCH" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["comments", comment.entity_type, comment.entity_id] }),
    onError: (error) => toast.error(error.message),
  });
  const { author } = comment;
  const name =
    [author?.first_name, author?.last_name].filter(Boolean).join(" ") || author?.username || "Utilisateur";

  return (
    <div className="flex gap-3">
      <Avatar>
        <AvatarImage src={author?.profile_picture || undefined} alt="" className="object-cover" />
        <AvatarFallback>{name.replace(/^@/, "").charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold">{name}</span>
          <time dateTime={new Date(comment.created_at).toISOString()} className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true, locale: fr })}
          </time>
        </p>
        <p className="whitespace-pre-line break-words">{comment.content}</p>
        <div className="-ml-2 flex items-center gap-1 text-muted-foreground">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => like.mutate()}
            disabled={!canLike || like.isPending || like.isSuccess}
            aria-label={`J'aime le commentaire de ${name}, ${comment.like_count ?? 0} mention${(comment.like_count ?? 0) > 1 ? "s" : ""}`}
          >
            <Heart className={cn(like.isSuccess && "fill-current text-primary")} aria-hidden />
            {comment.like_count ?? 0}
          </Button>
          {onReply && (
            <Button variant="ghost" size="sm" onClick={onReply} aria-expanded={isReplying}>
              Répondre
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

interface CommentFormProps extends EntityCommentsProps {
  label: string;
  parentId?: number;
  onPosted?: () => void;
}

function CommentForm({ entityType, entityId, label, parentId, onPosted }: CommentFormProps) {
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");
  const post = useMutation({
    mutationFn: () => {
      const body = new FormData();
      body.append("content", content.trim());
      body.append("message_type", "comment");
      body.append("entity_type", entityType);
      body.append("entity_id", String(entityId));
      if (parentId) body.append("parent_message_id", String(parentId));
      return fetchJson("/api/messages", { method: "POST", body });
    },
    onSuccess: () => {
      setContent("");
      toast.success(parentId ? "Réponse publiée" : "Commentaire publié");
      onPosted?.();
      return queryClient.invalidateQueries({ queryKey: ["comments", entityType, entityId] });
    },
    onError: (error) => toast.error(error.message),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (content.trim()) post.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-3", parentId && "ml-4 sm:ml-11")}>
      <Textarea
        aria-label={label}
        placeholder={`${label}…`}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        disabled={post.isPending}
        rows={3}
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={post.isPending || !content.trim()}>
          {post.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          Publier
        </Button>
      </div>
    </form>
  );
}
