// app/matches/page.tsx
"use client";

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { MatchesHeader } from "@/components/pages/matches/matches-header";
import { MatchesFilters } from "@/components/pages/matches/matches-filters";
import { MatchesGrid } from "@/components/pages/matches/matches-grid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { useMatches } from "@/hooks/use-matches";
import { useMatchFilters } from "@/hooks/use-match-filters";
import {
  Grid,
  List,
  RefreshCw,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  FilterX,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MatchesList } from "@/components/pages/matches/matches-list";
import { MatchesStats } from "@/components/pages/matches/matches-stats";
import { formatMatchStatus } from "@/utils/format-labels";
import { MatchFilters, MatchStatusGroup } from "@/types";

const TABS: { value: MatchStatusGroup; label: string; empty: string }[] = [
  { value: "all", label: "Tous", empty: "Aucun combat à afficher." },
  { value: "live", label: "En direct", empty: "Aucun combat en direct pour le moment." },
  { value: "upcoming", label: "À venir", empty: "Aucun combat programmé pour le moment." },
  { value: "completed", label: "Terminés", empty: "Aucun combat terminé." },
];

function MatchesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(true);
  const [activeTab, setActiveTab] = useState<MatchStatusGroup>("all");

  // `?tab=live` ouvre directement l'onglet demandé
  const requestedTab = searchParams.get("tab");
  useEffect(() => {
    if (requestedTab === "live" || requestedTab === "upcoming" || requestedTab === "completed") {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  // Extraire les filtres initiaux depuis l'URL (searchParams)
  const initialUrlFilters = useMemo<MatchFilters>(() => {
    const f: MatchFilters = {};
    const status = searchParams.get("status");
    const date = searchParams.get("date");
    const period = searchParams.get("period");
    const edition = searchParams.get("edition") || searchParams.get("edition_id");
    const group = searchParams.get("group") || searchParams.get("group_id");
    const subGroup =
      searchParams.get("sub-group") ||
      searchParams.get("sub_group") ||
      searchParams.get("sub_group_id");
    const phase = searchParams.get("phase") || searchParams.get("phase_id");
    const competition =
      searchParams.get("competition") || searchParams.get("competition_id");
    const page = searchParams.get("page");

    if (status) f.status = status as MatchFilters["status"];
    if (date) f.date = date;
    if (period) f.period = period as MatchFilters["period"];
    if (edition) f.edition_id = Number(edition);
    if (group) f.group_id = Number(group);
    if (subGroup) f.sub_group_id = Number(subGroup);
    if (phase) f.phase_id = Number(phase);
    if (competition) f.competition_id = Number(competition);
    if (page) f.page = Number(page);

    return f;
  }, [searchParams]);

  // Hook de gestion des filtres UI
  const filterState = useMatchFilters({
    initialEditionId: initialUrlFilters.edition_id,
    initialPhaseId: initialUrlFilters.phase_id,
    initialGroupId: initialUrlFilters.group_id,
  });

  const [appliedFilters, setAppliedFilters] = useState<MatchFilters>(initialUrlFilters);

  // Hook des matches avec autoFetch TOUJOURS à true pour garantir le chargement initial immédiat
  const {
    matches,
    counts,
    isLoading,
    error,
    stats,
    updateFilter,
    updateFilters,
    refetch,
    goToPage,
    nextPage,
    prevPage,
  } = useMatches({
    initialFilters: { ...appliedFilters, status_group: "all" },
    priorityOrder: false, // L'ordre vient du serveur
    autoFetch: true, // Corrigé : Ne jamais laisser false au chargement initial
  });

  // Synchroniser les filtres du composant de filtre avec appliedFilters et updateFilters
  useEffect(() => {
    const timer = setTimeout(() => {
      const built = filterState.buildFilters;
      const merged: MatchFilters = {
        ...initialUrlFilters,
        ...built,
      };
      setAppliedFilters(merged);
      updateFilters(merged);
    }, 250);

    return () => clearTimeout(timer);
  }, [filterState.buildFilters, initialUrlFilters, updateFilters]);

  // Déclencher manuellement la recherche
  const handleSearch = useCallback(() => {
    const built = filterState.buildFilters;
    const merged: MatchFilters = {
      ...initialUrlFilters,
      ...built,
    };
    setAppliedFilters(merged);
    updateFilters(merged);
  }, [filterState.buildFilters, initialUrlFilters, updateFilters]);

  // L'onglet filtre côté serveur : il porte sur tous les combats, pas sur la page affichée
  useEffect(() => {
    updateFilter("status_group", activeTab);
  }, [activeTab, updateFilter]);

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <Typography variant="h3" className="text-destructive mb-4">
            Erreur de chargement
          </Typography>
          <Typography variant="body-base" theme="muted" className="mb-6">
            {error.message}
          </Typography>
          <Button onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen bg-gradient-to-b from-background to-muted/20"
    >
      {/* Header */}
      <MatchesHeader />

      <div className="container mx-auto px-4 py-6">
        {/* Stats et filtres rapides */}
        <MatchesStats counts={counts} />

        {/* Contrôles principaux */}
        <div className="flex flex-col lg:flex-row gap-6 mb-8">
          {/* Filtres (côté gauche) */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="lg:w-1/4"
            >
              <div className="sticky top-6">
                <MatchesFilters {...filterState} />
                <Button
                  className="w-full mt-4"
                  onClick={handleSearch}
                  disabled={filterState.loading || isLoading}
                >
                  {filterState.loading || isLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      Chargement...
                    </>
                  ) : (
                    "Rechercher"
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {/* Contenu principal */}
          <div className={`flex-1 ${showFilters ? "lg:w-3/4" : "w-full"}`}>
            {/* Barre de contrôle */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 p-4 bg-card rounded-xl border">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="gap-2"
                >
                  {showFilters ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                  {showFilters ? "Masquer" : "Afficher"} filtres
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant={viewMode === "grid" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                    className="gap-2"
                  >
                    <Grid className="h-4 w-4" />
                    Grille
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                    className="gap-2"
                  >
                    <List className="h-4 w-4" />
                    Liste
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Typography variant="body-sm" theme="muted">
                  {counts[activeTab]} combat{counts[activeTab] > 1 ? "s" : ""}
                </Typography>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  disabled={isLoading}
                  className="gap-2"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                  />
                  Actualiser
                </Button>
              </div>
            </div>

            {/* Affichage des filtres actifs */}
            {Object.keys(appliedFilters).filter((k) => appliedFilters[k as keyof MatchFilters] !== undefined && k !== "page" && k !== "limit").length > 0 && (
              <div className="mb-6 p-4 bg-muted/30 rounded-lg flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Typography variant="body-sm" weight="medium" className="mr-2">
                    Filtres actifs :
                  </Typography>
                  {appliedFilters.competition_id && (
                    <Badge variant="secondary">Compétition #{appliedFilters.competition_id}</Badge>
                  )}
                  {appliedFilters.edition_id && (
                    <Badge variant="secondary">Édition #{appliedFilters.edition_id}</Badge>
                  )}
                  {appliedFilters.phase_id && (
                    <Badge variant="secondary">Phase #{appliedFilters.phase_id}</Badge>
                  )}
                  {appliedFilters.group_id && (
                    <Badge variant="secondary">Groupe #{appliedFilters.group_id}</Badge>
                  )}
                  {appliedFilters.sub_group_id && (
                    <Badge variant="secondary">Rencontre #{appliedFilters.sub_group_id}</Badge>
                  )}
                  {appliedFilters.status && (
                    <Badge variant="secondary">Statut : {formatMatchStatus(appliedFilters.status)}</Badge>
                  )}
                  {appliedFilters.date && (
                    <Badge variant="secondary">Date : {appliedFilters.date}</Badge>
                  )}
                  {appliedFilters.period && (
                    <Badge variant="secondary">Période : {appliedFilters.period}</Badge>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    filterState.resetAll();
                    setAppliedFilters({});
                    updateFilters({});
                  }}
                  className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1"
                >
                  <FilterX className="h-3 w-3" />
                  Effacer tout
                </Button>
              </div>
            )}

            {/* Onglets par statut */}
            <Tabs
              value={activeTab}
              onValueChange={(v: any) => setActiveTab(v)}
              className="mb-8"
            >
              <TabsList className="w-full">
                {TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              {TABS.map((tab) => (
                <TabsContent key={tab.value} value={tab.value} className="mt-6">
                  {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-64 bg-muted animate-pulse rounded-xl" />
                      ))}
                    </div>
                  ) : matches.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
                      {tab.empty}
                    </p>
                  ) : viewMode === "grid" ? (
                    <MatchesGrid matches={matches} />
                  ) : (
                    <MatchesList matches={matches} />
                  )}
                </TabsContent>
              ))}
            </Tabs>

            {/* Pagination fonctionnelle */}
            {stats.totalPages > 1 && (
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-8 pt-6 border-t">
                <Button
                  variant="outline"
                  onClick={prevPage}
                  disabled={!stats.hasPrev || isLoading}
                  className="gap-2"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Précédent
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(stats.totalPages, 5) }).map((_, idx) => {
                    let pageNum = idx + 1;
                    if (stats.totalPages > 5 && stats.currentPage > 3) {
                      pageNum = stats.currentPage - 3 + idx;
                      if (pageNum > stats.totalPages) pageNum = stats.totalPages - (4 - idx);
                    }
                    if (pageNum < 1) pageNum = 1;
                    return (
                      <Button
                        key={pageNum}
                        variant={stats.currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(pageNum)}
                        disabled={isLoading}
                        className="h-8 w-8 p-0"
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                  <Typography variant="body-sm" theme="muted" className="ml-2">
                    sur {stats.totalPages}
                  </Typography>
                </div>

                <Button
                  variant="outline"
                  onClick={nextPage}
                  disabled={!stats.hasNext || isLoading}
                  className="gap-2"
                >
                  Suivant
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function MatchesPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-12 text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
          <Typography variant="body-base" theme="muted">
            Chargement des combats...
          </Typography>
        </div>
      }
    >
      <MatchesContent />
    </Suspense>
  );
}
