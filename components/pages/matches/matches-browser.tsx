"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/pages/shared/page-header";
import { ListPagination } from "@/components/shared/list-pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMatches } from "@/hooks/use-matches";
import { nigerToday, NIGER_TZ } from "@/lib/editions/current";
import type { MatchEdition } from "@/lib/server/public-pages";
import { cn } from "@/lib/utils";
import type { Match, MatchStatusGroup } from "@/types";
import { MatchCard } from "./match-card";

const TABS: { value: MatchStatusGroup; label: string; empty: string }[] = [
  { value: "all", label: "Tous", empty: "Aucun combat à afficher." },
  { value: "live", label: "En direct", empty: "Aucun combat en direct pour le moment." },
  { value: "upcoming", label: "À venir", empty: "Aucun combat programmé pour le moment." },
  { value: "completed", label: "Terminés", empty: "Aucun combat terminé." },
];

const DAY = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: NIGER_TZ,
});

/** Combats d'une même journée réunis, dans l'ordre reçu du serveur. */
function groupByDay(matches: Match[]) {
  const today = nigerToday();
  const days = new Map<string, { label: string; matches: Match[] }>();
  for (const match of matches) {
    const date = new Date(match.match_date);
    const isValid = !Number.isNaN(date.getTime());
    const key = isValid ? nigerToday(date) : "";
    const label = !isValid ? "Date à venir" : key === today ? "Aujourd'hui" : DAY.format(date);
    const day = days.get(key) ?? { label, matches: [] };
    day.matches.push(match);
    days.set(key, day);
  }
  return [...days.entries()];
}

/** Les filtres vivent dans l'adresse : une page filtrée se partage et le bouton retour fonctionne. */
export function MatchesBrowser({ editions }: { editions: MatchEdition[] }) {
  const pathname = usePathname();
  const params = useSearchParams();

  const number = (...names: string[]) => {
    const value = names.map((name) => params.get(name)).find(Boolean);
    return value && /^\d{1,9}$/.test(value) ? Number(value) : undefined;
  };
  const tab = TABS.find(({ value }) => value === params.get("tab")) ?? TABS[0];
  const editionId = number("edition", "edition_id");
  const phaseId = number("phase", "phase_id");
  const date = params.get("date") ?? "";
  const page = number("page") || 1;
  const phases = editions.find((edition) => edition.id === editionId)?.phases ?? [];

  const { matches, counts, totalPages, isLoading, isRefreshing, error, refetch } = useMatches({
    status_group: tab.value,
    edition_id: editionId,
    phase_id: phaseId,
    group_id: number("group", "group_id"),
    sub_group_id: number("sub-group", "sub_group", "sub_group_id"),
    competition_id: number("competition", "competition_id"),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
    page,
  });

  // Seule la liste change : pas besoin de redemander la page au serveur
  const setAddress = (search: string) =>
    window.history.replaceState(null, "", search ? `${pathname}?${search}` : pathname);
  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setAddress(next.toString());
  };
  const isFiltered = [...params.keys()].some((key) => key !== "tab" && key !== "page");

  return (
    <div className="space-y-6">
      <Tabs value={tab.value} onValueChange={(value) => update({ tab: value === "all" ? undefined : value })}>
        <TabsList className="w-full" aria-label="État des combats">
          {TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} className="min-w-0 gap-1.5 px-1.5 sm:px-3">
              <span className="truncate">{label}</span>
              {!isLoading && !error && (
                <span
                  className={cn(
                    "hidden text-xs tabular-nums text-muted-foreground sm:inline",
                    value === "live" && counts.live > 0 && "text-red-600 dark:text-red-400",
                  )}
                >
                  {counts[value]}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        <Select
          value={editionId ? String(editionId) : "all"}
          onValueChange={(value) =>
            update({
              edition: value === "all" ? undefined : value,
              edition_id: undefined,
              phase: undefined,
              phase_id: undefined,
            })
          }
        >
          <SelectTrigger className="col-span-2 w-full min-w-0 sm:w-64" aria-label="Édition">
            <SelectValue placeholder="Édition" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les éditions</SelectItem>
            {editions.map((edition) => (
              <SelectItem key={edition.id} value={String(edition.id)}>
                {edition.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {phases.length > 1 && (
          <Select
            value={phaseId ? String(phaseId) : "all"}
            onValueChange={(value) => update({ phase: value === "all" ? undefined : value, phase_id: undefined })}
          >
            <SelectTrigger className="w-full min-w-0 sm:w-48" aria-label="Phase">
              <SelectValue placeholder="Phase" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les phases</SelectItem>
              {phases.map((phase) => (
                <SelectItem key={phase.id} value={String(phase.id)}>
                  {phase.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Input
          type="date"
          value={date}
          onChange={(event) => update({ date: event.target.value || undefined })}
          aria-label="Jour du combat"
          className={cn("w-full min-w-0 sm:w-44", phases.length < 2 && "col-span-2")}
        />
        {isFiltered && (
          <Button
            type="button"
            variant="ghost"
            className="col-span-2"
            onClick={() => setAddress(tab.value === "all" ? "" : `tab=${tab.value}`)}
          >
            Effacer les filtres
          </Button>
        )}
      </div>

      {error ? (
        <div className="space-y-4 rounded-lg border border-dashed p-10 text-center">
          <p className="text-muted-foreground">Impossible de charger les combats.</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            Réessayer
          </Button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Chargement des combats">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <EmptyState>{isFiltered ? "Aucun combat ne correspond à ces filtres." : tab.empty}</EmptyState>
      ) : (
        <div className={cn("space-y-8 transition-opacity", isRefreshing && "opacity-60")} aria-busy={isRefreshing}>
          {groupByDay(matches).map(([key, day]) => (
            <section key={key} aria-labelledby={`jour-${key}`} className="space-y-3">
              <h2 id={`jour-${key}`} className="text-lg font-semibold first-letter:uppercase">
                {day.label}
              </h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {day.matches.map((match) => (
                  <li key={match.id}>
                    <MatchCard match={match} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <ListPagination
        page={page}
        totalPages={totalPages}
        onPageChange={(target) => {
          update({ page: target > 1 ? String(target) : undefined });
          window.scrollTo({ top: 0 });
        }}
      />
    </div>
  );
}
