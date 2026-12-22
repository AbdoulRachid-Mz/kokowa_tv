// components/shared/entity-delete-provider.tsx
"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuthContext } from "@/contexts/auth-context";
import { deleteEntity, previewEntityDeletion } from "@/actions/delete-entity";
import type { DeletableEntityType, DeletionCount } from "@/lib/deletable-entities";

const CONFIRMATION_WORD = "SUPPRIMER";

export interface DeleteRequest {
  type: DeletableEntityType;
  id: number;
  /** Nom affiché dans la confirmation, ex. « l'édition 3 (2024) ». */
  name: string;
  /** Page à ouvrir ensuite, quand la page courante est celle de l'élément supprimé. */
  redirectPath?: string;
  /** Pour les pages qui chargent leurs données sans React Query. */
  onDeleted?: () => void;
}

interface EntityDeleteContextValue {
  canDelete: boolean;
  requestDelete: (request: DeleteRequest) => void;
}

const EntityDeleteContext = createContext<EntityDeleteContextValue>({
  canDelete: false,
  requestDelete: () => {},
});

/** Fournit à toute l'administration une seule fenêtre de suppression. */
export function EntityDeleteProvider({ children }: { children: ReactNode }) {
  const { isAdmin, isEditor } = useAuthContext();
  const [request, setRequest] = useState<DeleteRequest | null>(null);
  const canDelete = isAdmin || isEditor;
  const value = useMemo(() => ({ canDelete, requestDelete: setRequest }), [canDelete]);

  return (
    <EntityDeleteContext.Provider value={value}>
      {children}
      {request && (
        <EntityDeleteDialog
          key={`${request.type}-${request.id}`}
          request={request}
          onClose={() => setRequest(null)}
        />
      )}
    </EntityDeleteContext.Provider>
  );
}

export function useEntityDelete() {
  const { canDelete, requestDelete } = useContext(EntityDeleteContext);

  /**
   * `onDelete` d'une card. Vaut `undefined` si l'utilisateur ne peut pas supprimer,
   * ce qui masque l'action dans le menu.
   */
  const deleteHandler = useCallback(
    <T extends { id: number }>(
      type: DeletableEntityType,
      getName: (item: T) => string,
      onDeleted?: () => void,
    ) =>
      canDelete
        ? (item: T) => requestDelete({ type, id: Number(item.id), name: getName(item), onDeleted })
        : undefined,
    [canDelete, requestDelete],
  );

  return { canDelete, requestDelete, deleteHandler };
}

function CountList({ counts }: { counts: DeletionCount[] }) {
  return (
    <ul className="mt-1 list-disc pl-5">
      {counts.map(({ label, count }) => (
        <li key={label}>
          {count} {label}
        </li>
      ))}
    </ul>
  );
}

function EntityDeleteDialog({ request, onClose }: { request: DeleteRequest; onClose: () => void }) {
  const { type, id, name, redirectPath, onDeleted } = request;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirmation, setConfirmation] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const preview = useQuery({
    queryKey: ["deletion-preview", type, id],
    queryFn: () => previewEntityDeletion(type, id),
    staleTime: 0,
    gcTime: 0,
  });

  const impact = preview.data?.success ? preview.data.impact : null;
  const previewError = preview.isError
    ? "Impossible de vérifier les données liées. Vérifiez votre connexion et réessayez."
    : preview.data && !preview.data.success
      ? preview.data.error
      : null;
  const isBlocked = Boolean(impact?.blockers.length);
  const hasDependents = Boolean(impact?.dependents.length);
  const isConfirmed = !hasDependents || confirmation.trim().toUpperCase() === CONFIRMATION_WORD;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteEntity(type, id, hasDependents);
      if (!result.success) {
        toast.error(result.error);
        void preview.refetch();
        return;
      }
      toast.success("Suppression effectuée");
      onClose();
      onDeleted?.();
      if (redirectPath) router.push(redirectPath);
      // Une cascade touche plusieurs listes : toutes sont à recharger. Si on quitte la
      // page, ne pas recharger maintenant l'élément qui vient de disparaître.
      void queryClient.invalidateQueries({ refetchType: redirectPath ? "none" : "active" });
    } catch {
      toast.error("La suppression n'a pas pu être confirmée. Rechargez la page pour vérifier.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !isDeleting && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {isBlocked ? "Suppression impossible" : "Confirmer la suppression"}
          </DialogTitle>
          <DialogDescription>
            {isBlocked
              ? `Impossible de supprimer ${name} pour le moment.`
              : `Voulez-vous vraiment supprimer ${name} ? Cette action est irréversible.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm" aria-live="polite">
          {preview.isPending && (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Vérification des données liées…
            </p>
          )}
          {previewError && <p className="text-destructive">{previewError}</p>}
          {impact && isBlocked && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3">
              Encore lié à :
              <CountList counts={impact.blockers} />
              <p className="mt-2">Supprimez ou modifiez d&apos;abord ces données.</p>
            </div>
          )}
          {impact && !isBlocked && hasDependents && (
            <>
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3">
                Seront aussi supprimés définitivement :
                <CountList counts={impact.dependents} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="delete-confirmation">
                  Tapez {CONFIRMATION_WORD} pour confirmer
                </Label>
                <Input
                  id="delete-confirmation"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  autoComplete="off"
                  disabled={isDeleting}
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isDeleting}>
            {isBlocked ? "Fermer" : "Annuler"}
          </Button>
          {!isBlocked && (
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={!impact || !isConfirmed || isDeleting || preview.isFetching}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isDeleting ? "Suppression…" : "Supprimer"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
