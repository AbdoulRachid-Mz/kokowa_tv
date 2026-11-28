"use client";

// Commentaires signalés depuis l'app : l'équipe supprime le commentaire ou ignore le signalement.
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Flag, Trash2, CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPendingMessageReports, resolveMessageReports } from "@/actions/message-reports";

const REASONS: Record<string, string> = {
  spam: "Spam ou publicité",
  insulte: "Propos injurieux ou haineux",
  inapproprie: "Contenu inapproprié",
  autre: "Autre",
};

type Report = Awaited<ReturnType<typeof getPendingMessageReports>>[number];

export default function MessageReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReports(await getPendingMessageReports());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resolve = async (messageId: number, action: "delete" | "dismiss") => {
    setBusy(messageId);
    try {
      await resolveMessageReports(messageId, action);
      toast.success(action === "delete" ? "Commentaire supprimé" : "Signalement ignoré");
      setReports((list) => list.filter((r) => r.messageId !== messageId));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action impossible");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Flag className="h-6 w-6 text-red-600" /> Commentaires signalés
          </h1>
          <p className="text-sm text-muted-foreground">
            Signalés par les utilisateurs de l&apos;app. À traiter rapidement (exigence de Google Play).
          </p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualiser
        </Button>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Chargement…</p>
      ) : reports.length === 0 ? (
        <Card>
          <CardContent className="flex items-center gap-3 py-8 text-muted-foreground">
            <CheckCircle2 className="h-5 w-5 text-green-600" /> Aucun commentaire signalé en attente.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <Card key={r.messageId}>
              <CardContent className="space-y-3 pt-6">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-semibold text-red-700">
                    {r.count} signalement{r.count > 1 ? "s" : ""}
                  </span>
                  {r.reasons.map((reason) => (
                    <span key={reason} className="rounded-full bg-muted px-2.5 py-0.5">
                      {REASONS[reason] ?? reason}
                    </span>
                  ))}
                  <span className="text-muted-foreground">
                    Commentaire n°{r.messageId}
                    {r.entityType ? ` · ${r.entityType} ${r.entityId ?? ""}` : ""} · dernier le{" "}
                    {new Date(r.lastAt).toLocaleString("fr-FR", { timeZone: "Africa/Niamey" })}
                  </span>
                </div>
                <blockquote className="rounded-md border-l-4 border-red-300 bg-muted/50 p-3 text-sm">
                  {r.messageContent || <em>(contenu vide)</em>}
                </blockquote>
                <div className="flex flex-wrap gap-2">
                  <Button variant="destructive" disabled={busy === r.messageId} onClick={() => resolve(r.messageId, "delete")}>
                    <Trash2 className="mr-2 h-4 w-4" /> Supprimer le commentaire
                  </Button>
                  <Button variant="outline" disabled={busy === r.messageId} onClick={() => resolve(r.messageId, "dismiss")}>
                    Ignorer le signalement
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
