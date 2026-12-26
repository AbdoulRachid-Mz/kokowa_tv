// components/shared/empty-tables-dialog.tsx
"use client";

import { useEffect, useState } from "react";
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
import { emptySelectedTables, previewEmptyTables } from "@/actions/database";
import type { EmptyTablesPlan } from "@/lib/protected-tables";
import { CONFIRMATION_WORD } from "@/lib/deletable-entities";


interface EmptyTablesDialogProps {
  tables: string[];
  onClose: () => void;
  onEmptied: () => void;
}

/** Montre tout ce qui sera effacé, puis demande une confirmation saisie au clavier. */
export function EmptyTablesDialog({ tables, onClose, onEmptied }: EmptyTablesDialogProps) {
  const [plan, setPlan] = useState<EmptyTablesPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    previewEmptyTables(tables)
      .then((result) => {
        if (!isCurrent) return;
        if (result.success) setPlan(result.plan);
        else setError(result.error);
      })
      .catch(() => isCurrent && setError("Impossible d'analyser les tables. Réessayez."));
    return () => {
      isCurrent = false;
    };
  }, [tables]);

  const added = plan?.emptied.filter((entry) => !entry.requested) ?? [];
  const totalRows = plan?.emptied.reduce((sum, { rows }) => sum + rows, 0) ?? 0;
  const canConfirm = plan !== null && confirmation.trim().toUpperCase() === CONFIRMATION_WORD;

  const handleConfirm = async () => {
    if (!plan) return;
    setIsRunning(true);
    try {
      const result = await emptySelectedTables(tables, plan.emptied.map(({ table }) => table));
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      onEmptied();
      onClose();
    } catch {
      toast.error("L'opération n'a pas pu être confirmée. Actualisez la page pour vérifier.");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !isRunning && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {tables.length === 1 ? `Vider la table « ${tables[0]} »` : `Vider ${tables.length} tables`}
          </DialogTitle>
          <DialogDescription>
            Toutes les lignes seront effacées définitivement. La structure des tables est conservée.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm" aria-live="polite">
          {error && <p className="text-destructive">{error}</p>}
          {!plan && !error && (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Analyse des tables liées…
            </p>
          )}
          {plan && (
            <>
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3">
                <p className="font-medium">
                  {plan.emptied.length} table(s) vidée(s), {totalRows.toLocaleString("fr-FR")} ligne(s) effacée(s)
                </p>
                <ul className="mt-2 max-h-48 overflow-y-auto">
                  {plan.emptied.map(({ table, rows, requested }) => (
                    <li key={table} className="flex justify-between gap-4 py-0.5">
                      <span>
                        {table}
                        {!requested && <em className="text-muted-foreground"> (liée)</em>}
                      </span>
                      <span>{rows.toLocaleString("fr-FR")}</span>
                    </li>
                  ))}
                </ul>
                {added.length > 0 && (
                  <p className="mt-2">
                    Les tables « liées » n&apos;étaient pas sélectionnées, mais leurs lignes ne peuvent pas
                    exister sans les tables choisies.
                  </p>
                )}
              </div>
              {plan.detached.length > 0 && (
                <div className="rounded-md border p-3">
                  <p className="font-medium">Lignes conservées, mais qui perdent leur lien :</p>
                  <ul className="mt-2 max-h-32 overflow-y-auto">
                    {plan.detached.map(({ table, column, rows }) => (
                      <li key={`${table}.${column}`} className="flex justify-between gap-4 py-0.5">
                        <span>
                          {table}.{column}
                        </span>
                        <span>{rows.toLocaleString("fr-FR")}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="empty-confirmation">Tapez {CONFIRMATION_WORD} pour confirmer</Label>
                <Input
                  id="empty-confirmation"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  autoComplete="off"
                  disabled={isRunning}
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isRunning}>
            Annuler
          </Button>
          <Button type="button" variant="destructive" onClick={handleConfirm} disabled={!canConfirm || isRunning}>
            {isRunning && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isRunning ? "Suppression…" : "Vider définitivement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
