"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BarChart3, Calendar, Download, Loader2, RefreshCw, Search, Trophy } from "lucide-react";
import { toast } from "sonner";
import type { AchievementStats } from "@/actions/archives";
import { ListPagination } from "@/components/shared/list-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Typography } from "@/components/ui/typography";
import { useDebounce } from "@/hooks/use-debounce";
import { exportAllPages } from "@/lib/client/export-csv";
import { fetchJson } from "@/lib/client/fetch-json";
import type { ArchiveFighterAchievement, PaginatedResponse } from "@/types";
import { ACHIEVEMENT_POSITIONS, achievementPosition } from "@/utils/format-labels";

const SORTS = [
  { value: "newest", label: "Ajout le plus récent" },
  { value: "oldest", label: "Ajout le plus ancien" },
  { value: "year_desc", label: "Année (décroissant)" },
  { value: "year_asc", label: "Année (croissant)" },
];

const formatDay = (date: string) => new Date(date).toLocaleDateString("fr-FR");

export default function AchievementHistoryPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const search = useDebounce(searchTerm.trim(), 300);
  const [filters, setFilters] = useState({ position: "all", year: "all", sort: "newest" });
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const loadPage = (page: number, limit: number) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sort: filters.sort,
      with_fighter: "true",
      with_region: "true",
      with_edition: "true",
    });
    if (search) params.set("search", search);
    if (filters.position !== "all") params.set("position", filters.position);
    if (filters.year !== "all") params.set("year", filters.year);
    return fetchJson<PaginatedResponse<ArchiveFighterAchievement>>(`/api/archives?${params}`);
  };

  const history = useQuery({
    queryKey: ["entities", "archives", "history", page, search, filters],
    queryFn: () => loadPage(page, 20),
    placeholderData: keepPreviousData,
  });
  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ["entity-stats", "archives"],
    queryFn: () => fetchJson<AchievementStats>("/api/archives/stats"),
  });

  const items = history.data?.data ?? [];

  const updateFilter = (key: keyof typeof filters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const count = await exportAllPages("palmares", loadPage);
      if (count > 0) toast.success(`${count} palmarès exportés`);
      else toast.info("Aucun palmarès à exporter");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <Typography variant="h2" weight="bold" className="mb-2">
            Historique des palmarès
          </Typography>
          <Typography variant="body-lg" theme="muted">
            Suivi des palmarès ajoutés
          </Typography>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleExport} variant="outline" disabled={exporting}>
            {exporting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Exporter
          </Button>
          <Button
            onClick={() => {
              void history.refetch();
              void refetchStats();
            }}
            disabled={history.isFetching}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Derniers ajouts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats?.by_day.map((item) => (
              <div key={item.date} className="flex justify-between items-center">
                <Typography variant="body-sm">{formatDay(item.date)}</Typography>
                <Badge variant="secondary">{item.count}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Par place
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats?.by_position.map((item) => {
              const { label, color } = achievementPosition(item.position);
              return (
                <div key={item.position} className="flex justify-between items-center">
                  <Badge className={color}>{label}</Badge>
                  <Typography variant="body-sm" weight="medium">
                    {item.count}
                  </Typography>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Par année
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats?.by_year.slice(0, 5).map((item) => (
              <div key={item.year} className="flex justify-between items-center">
                <Typography variant="body-sm">{item.year}</Typography>
                <Badge variant="outline">{item.count}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Filtres */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Titre ou lutteur..."
                aria-label="Rechercher un titre ou un lutteur"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="pl-10"
              />
            </div>

            <Select value={filters.position} onValueChange={(value) => updateFilter("position", value)}>
              <SelectTrigger className="w-full" aria-label="Place">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les places</SelectItem>
                {Object.entries(ACHIEVEMENT_POSITIONS).map(([value, { label }]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.year} onValueChange={(value) => updateFilter("year", value)}>
              <SelectTrigger className="w-full" aria-label="Année">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les années</SelectItem>
                {stats?.by_year.map(({ year }) => (
                  <SelectItem key={year} value={String(year)}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.sort} onValueChange={(value) => updateFilter("sort", value)}>
              <SelectTrigger className="w-full" aria-label="Trier par">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Liste */}
      <Card>
        <CardHeader>
          <CardTitle>{history.data?.pagination.total ?? 0} palmarès</CardTitle>
        </CardHeader>
        <CardContent>
          {history.isPending ? (
            <div className="text-center py-12" role="status">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
              <Typography variant="body-lg" className="mt-4">
                Chargement de l&apos;historique...
              </Typography>
            </div>
          ) : history.isError ? (
            <div className="text-center py-12">
              <Typography variant="body-lg" theme="muted">
                {history.error.message}
              </Typography>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12">
              <Typography variant="body-lg" theme="muted">
                Aucun palmarès trouvé
              </Typography>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const position = achievementPosition(item.position);
                const details = [
                  [item.fighter?.first_name, item.fighter?.last_name].filter(Boolean).join(" "),
                  item.region?.name,
                  item.edition?.edition_number && `Édition ${item.edition.edition_number}`,
                ].filter(Boolean);
                return (
                  <Link key={item.id} href={`/ad/achievements/${item.id}`} className="block">
                    <Card className="hover:bg-muted/50 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <Typography variant="body-lg" weight="medium">
                              {item.title}
                            </Typography>
                            <Typography variant="body-sm" theme="muted">
                              {details.join(" • ")}
                            </Typography>
                          </div>
                          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                            <Badge className={position.color}>
                              {position.icon} {position.label} · {item.year}
                            </Badge>
                            <Typography variant="caption2" theme="muted">
                              Ajouté le {formatDay(item.created_at)}
                              {item.is_active === false && " · masqué du site"}
                            </Typography>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="mt-6">
            <ListPagination
              page={page}
              totalPages={history.data?.pagination.totalPages ?? 1}
              onPageChange={setPage}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
