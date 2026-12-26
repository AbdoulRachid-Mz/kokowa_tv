"use client";

import React, { useMemo } from "react";
import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Grid, List, Plus, RefreshCw, LayoutGrid, GalleryHorizontal, Download } from "lucide-react";
import { ListPagination } from "@/components/shared/list-pagination";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EntityType, toPluralEntityType } from "@/lib/entity-utils";
import { ViewMode } from "@/types";

// Types génériques
export interface EntityListProps<T = any> {
  // Données et configuration
  title: string;
  description?: string;
  entityType: EntityType;
  data: T[];
  total: number;
  loading?: boolean;
  customHeader?: React.ReactNode;

  // Pagination
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;

  // Recherche et filtres
  searchTerm: string;
  onSearchChange: (search: string) => void;
  filters: Record<string, any>;
  onFilterChange: (filters: Record<string, any>) => void;

  // Actions
  onAdd?: () => void;
  onRefresh?: () => void;
  onExport?: () => void;

  // Affichage
  viewMode?: ViewMode;
  itemsPerView?: {
    mobile?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  onViewModeChange?: (mode: ViewMode) => void;

  // Renderers personnalisés
  renderCard: (
    item: T,
    viewMode: ViewMode,
  ) => React.ReactNode;
  renderStats?: () => React.ReactNode;

  // Filtres disponibles supplémentaires
  availableFilters?: Array<{
    key: string;
    label: string;
    options: Array<{ value: string; label: string }>;
  }>;
}

// Définition des filtres par entité
const getEntityFilters = (entityType: EntityType) => {
  const baseFilters = [
    {
      key: "limit",
      label: "Éléments par page",
      options: [
        { value: "10", label: "10" },
        { value: "20", label: "20" },
        { value: "50", label: "50" },
        { value: "100", label: "100" },
      ],
    },
  ];

  const pluralType = toPluralEntityType(entityType);

  const entityFiltersMap: Record<
    string,
    Array<{
      key: string;
      label: string;
      options: Array<{ value: string; label: string }>;
    }>
  > = {
    fighters: [
      {
        key: "is_active",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Actifs" },
          { value: "false", label: "Inactifs" },
        ],
      },
      {
        key: "is_champion",
        label: "Champion",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Champions" },
          { value: "false", label: "Non champions" },
        ],
      },
    ],
    regions: [],
    competitions: [
      {
        key: "status",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "upcoming", label: "À venir" },
          { value: "ongoing", label: "En cours" },
          { value: "completed", label: "Terminées" },
          { value: "cancelled", label: "Annulées" },
          { value: "postponed", label: "Reportées" },
        ],
      },
      {
        key: "is_active",
        label: "Actif",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    editions: [
      {
        key: "year",
        label: "Année",
        options: [
          { value: "all", label: "Toutes années" },
          { value: "2026", label: "2026" },
          { value: "2025", label: "2025" },
          { value: "2024", label: "2024" },
          { value: "2023", label: "2023" },
          { value: "2022", label: "2022" },
          { value: "2021", label: "2021" },
          { value: "2020", label: "2020" },
        ],
      },
      {
        key: "is_active",
        label: "Actif",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    matches: [
      {
        key: "status",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "scheduled", label: "Programmé" },
          { value: "round_break", label: "En pause" },
          { value: "live", label: "En direct" },
          { value: "reclamation", label: "En réclamation" },
          { value: "postponed", label: "Reporté" },
          { value: "completed", label: "Terminé" },
          { value: "cancelled", label: "Annulé" },
        ],
      },
    ],
    referees: [
      {
        key: "is_active",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Actifs" },
          { value: "false", label: "Inactifs" },
        ],
      },
      {
        key: "certification_level",
        label: "Niveau Certification",
        options: [
          { value: "all", label: "Tous niveaux" },
          { value: "regional", label: "Régional" },
          { value: "national", label: "National" },
          { value: "international", label: "International" },
        ],
      },
    ],
    phases: [
      {
        key: "phase_type",
        label: "Type de Phase",
        options: [
          { value: "all", label: "Tous" },
          { value: "qualification", label: "Qualification" },
          { value: "group", label: "Groupe" },
          { value: "knockout", label: "Élimination directe" },
          { value: "quarterfinal", label: "Quart de finale" },
          { value: "semifinal", label: "Demi-finale" },
          { value: "final", label: "Finale" },
        ],
      },
      {
        key: "is_completed",
        label: "Terminé",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    "phase-groups": [
      {
        key: "is_completed",
        label: "Terminé",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    "sub-groups": [
      {
        key: "is_completed",
        label: "Terminé",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    articles: [
      {
        key: "status",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "draft", label: "Brouillon" },
          { value: "published", label: "Publié" },
          { value: "archived", label: "Archivé" },
        ],
      },
      {
        key: "language",
        label: "Langue",
        options: [
          { value: "all", label: "Toutes" },
          { value: "fr", label: "Français" },
          { value: "ha", label: "Haoussa" },
          { value: "en", label: "Anglais" },
        ],
      },
    ],
    media: [
      {
        key: "file_type",
        label: "Type de fichier",
        options: [
          { value: "all", label: "Tous" },
          { value: "image", label: "Image" },
          { value: "video", label: "Vidéo" },
          { value: "document", label: "Document" },
          { value: "audio", label: "Audio" },
        ],
      },
    ],
    videos: [
      {
        key: "category",
        label: "Catégorie",
        options: [
          { value: "all", label: "Toutes" },
          { value: "match", label: "Combat" },
          { value: "interview", label: "Interview" },
          { value: "highlights", label: "Meilleurs moments" },
          { value: "training", label: "Entraînement" },
          { value: "documentary", label: "Documentaire" },
          { value: "ceremony", label: "Cérémonie" },
        ],
      },
      {
        key: "type",
        label: "Plateforme",
        options: [
          { value: "all", label: "Toutes" },
          { value: "youtube", label: "YouTube" },
          { value: "facebook", label: "Facebook" },
          { value: "tiktok", label: "TikTok" },
          { value: "upload", label: "Fichier envoyé" },
        ],
      },
      {
        key: "is_live",
        label: "En direct",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
      {
        key: "is_featured",
        label: "En vedette",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    messages: [
      {
        key: "message_type",
        label: "Type de message",
        options: [
          { value: "all", label: "Tous" },
          { value: "comment", label: "Commentaire" },
          { value: "direct_message", label: "Message direct" },
          { value: "group_message", label: "Message groupe" },
          { value: "match_commentary", label: "Commentaire combat" },
          { value: "system_notification", label: "Notification système" },
        ],
      },
    ],
    notifications: [
      {
        key: "notification_type",
        label: "Type de notification",
        options: [
          { value: "all", label: "Tous" },
          { value: "match_update", label: "Mise à jour combat" },
          { value: "fighter_update", label: "Mise à jour lutteur" },
          { value: "competition_update", label: "Mise à jour compétition" },
          { value: "system_notification", label: "Notification système" },
          { value: "achievement", label: "Réalisation" },
          { value: "message", label: "Message" },
        ],
      },
      {
        key: "is_read",
        label: "Lu",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    users: [
      {
        key: "role",
        label: "Rôle",
        options: [
          { value: "all", label: "Tous" },
          { value: "admin", label: "Administrateur" },
          { value: "editor", label: "Éditeur" },
          { value: "user", label: "Utilisateur" },
          { value: "moderator", label: "Modérateur" },
          { value: "fighter_manager", label: "Gestionnaire de lutteurs" },
        ],
      },
      {
        key: "is_active",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Actifs" },
          { value: "false", label: "Inactifs" },
        ],
      },
      {
        key: "is_verified",
        label: "Vérifié",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    coaches: [
      {
        key: "is_active",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Actifs" },
          { value: "false", label: "Inactifs" },
        ],
      },
      {
        key: "certification_level",
        label: "Niveau Certification",
        options: [
          { value: "all", label: "Tous niveaux" },
          { value: "regional", label: "Régional" },
          { value: "national", label: "National" },
          { value: "international", label: "International" },
        ],
      },
    ],
    transfers: [
      {
        key: "status",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "pending", label: "En attente" },
          { value: "approved", label: "Approuvé" },
          { value: "rejected", label: "Rejeté" },
          { value: "cancelled", label: "Annulé" },
        ],
      },
    ],
    advertisements: [
      {
        key: "position",
        label: "Position",
        options: [
          { value: "all", label: "Toutes" },
          { value: "header", label: "En-tête" },
          { value: "sidebar", label: "Barre latérale" },
          { value: "footer", label: "Pied de page" },
          { value: "inline", label: "En ligne" },
        ],
      },
      {
        key: "media_type",
        label: "Type média",
        options: [
          { value: "all", label: "Tous" },
          { value: "image", label: "Image" },
          { value: "video", label: "Vidéo" },
        ],
      },
      {
        key: "is_active",
        label: "Actif",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    interactions: [
      {
        key: "entity_type",
        label: "Type d'entité",
        options: [
          { value: "all", label: "Tous" },
          { value: "fighter", label: "Lutteur" },
          { value: "article", label: "Article" },
          { value: "video", label: "Vidéo" },
          { value: "match", label: "Combat" },
        ],
      },
      {
        key: "interaction_type",
        label: "Type d'interaction",
        options: [
          { value: "all", label: "Tous" },
          { value: "like", label: "Like" },
          { value: "comment", label: "Commentaire" },
          { value: "share", label: "Partage" },
          { value: "view", label: "Vue" },
        ],
      },
    ],
    archives: [
      {
        key: "year",
        label: "Année",
        options: [
          { value: "all", label: "Toutes années" },
          { value: "2026", label: "2026" },
          { value: "2025", label: "2025" },
          { value: "2024", label: "2024" },
          { value: "2023", label: "2023" },
          { value: "2022", label: "2022" },
          { value: "2021", label: "2021" },
          { value: "2020", label: "2020" },
        ],
      },
      {
        key: "position",
        label: "Position",
        options: [
          { value: "all", label: "Toutes positions" },
          { value: "1st", label: "1er" },
          { value: "2nd", label: "2e" },
          { value: "3rd", label: "3e" },
          { value: "finalist", label: "Finaliste" },
          { value: "semifinalist", label: "Demi-finaliste" },
          { value: "quarterfinalist", label: "Quart-finaliste" },
        ],
      },
    ],
    belts: [
      {
        key: "is_active",
        label: "Actif",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    "fighter-achievements": [
      {
        key: "year",
        label: "Année",
        options: [
          { value: "all", label: "Toutes années" },
          { value: "2026", label: "2026" },
          { value: "2025", label: "2025" },
          { value: "2024", label: "2024" },
          { value: "2023", label: "2023" },
          { value: "2022", label: "2022" },
          { value: "2021", label: "2021" },
          { value: "2020", label: "2020" },
        ],
      },
      {
        key: "position",
        label: "Position",
        options: [
          { value: "all", label: "Toutes positions" },
          { value: "1st", label: "1er" },
          { value: "2nd", label: "2e" },
          { value: "3rd", label: "3e" },
        ],
      },
    ],
    "edition-fighters": [
      {
        key: "status",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "active", label: "Actif" },
          { value: "eliminated", label: "Éliminé" },
        ],
      },
      {
        key: "is_champion",
        label: "Champion",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Oui" },
          { value: "false", label: "Non" },
        ],
      },
    ],
    "edition-regions": [
      {
        key: "status",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "active", label: "Actif" },
          { value: "eliminated", label: "Éliminé" },
        ],
      },
    ],
    "fighter-cards": [],
    teams: [
      {
        key: "is_active",
        label: "Statut",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Actifs" },
          { value: "false", label: "Inactifs" },
        ],
      },
      {
        key: "is_lead",
        label: "Responsable",
        options: [
          { value: "all", label: "Tous" },
          { value: "true", label: "Responsables" },
          { value: "false", label: "Membres" },
        ],
      },
      {
        key: "role",
        label: "Rôle",
        options: [
          { value: "all", label: "Tous les rôles" },
          { value: "Lead Developer", label: "Lead Developer" },
          { value: "UI/UX Designer", label: "UI/UX Designer" },
          { value: "Backend Engineer", label: "Backend Engineer" },
          { value: "Project Manager", label: "Project Manager" },
        ],
      },
    ],
  };

  return [...baseFilters, ...(entityFiltersMap[pluralType] || [])];
};

// Noms de classes complets : Tailwind ne voit pas ceux assemblés à l'exécution.
type Columns = Record<number, string>;
const COLUMNS = {
  mobile: { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5" } as Columns,
  md: { 1: "md:grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4", 5: "md:grid-cols-5" } as Columns,
  lg: { 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" } as Columns,
  xl: { 1: "xl:grid-cols-1", 2: "xl:grid-cols-2", 3: "xl:grid-cols-3", 4: "xl:grid-cols-4", 5: "xl:grid-cols-5" } as Columns,
};

const gridColumns = (count: NonNullable<EntityListProps["itemsPerView"]>) =>
  cn(
    COLUMNS.mobile[count.mobile ?? 1],
    COLUMNS.md[count.md ?? 2],
    COLUMNS.lg[count.lg ?? 2],
    COLUMNS.xl[count.xl ?? 3],
  );

export function EntityList<T = any>({
  title,
  description,
  entityType,
  data,
  total,
  loading = false,
  page,
  limit,
  onPageChange,
  onLimitChange,
  searchTerm,
  onSearchChange,
  filters,
  onFilterChange,
  onAdd,
  onRefresh,
  onExport,
  viewMode = "grid",
  itemsPerView = {
    mobile: viewMode === 'grid' ? 1 : viewMode === 'list' ? 1 : 2,
    md: viewMode === 'grid' ? 2 : viewMode === 'list' ? 1 : 3,
    lg: viewMode === 'grid' ? 2 : viewMode === 'list' ? 1 : 3,
    xl: viewMode === 'grid' ? 3 : viewMode === 'list' ? 1 : 4,
  },
  onViewModeChange,
  renderCard,
  renderStats,
  availableFilters = [],
  customHeader,
}: EntityListProps<T>) {
  const totalPages = Math.ceil(total / limit) || 1;

  // Obtenir les filtres pour cette entité
  const entityFilters = useMemo(() => {
    // Un filtre défini par la page remplace celui de même clé
    const byKey = new Map(getEntityFilters(entityType).map((filter) => [filter.key, filter]));
    for (const filter of availableFilters) byKey.set(filter.key, filter);
    return [...byKey.values()];
  }, [entityType, availableFilters]);

  return (
    <div className="space-y-4">
      {/* En-tête avec titre et actions ou customHeader */}
      {customHeader ? (
        customHeader
      ) : (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <Typography variant="body-lg" weight="bold" animated>
              {title}
            </Typography>
            {description && (
              <Typography variant="lead" theme="muted">
                {description}
              </Typography>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onViewModeChange && (
              <div className="flex border rounded-lg p-1 bg-muted/50">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => onViewModeChange("grid")}
                  className="h-8 w-8 p-0"
                  title="Grille"
                >
                  <Grid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => onViewModeChange("list")}
                  className="h-8 w-8 p-0"
                  title="Liste"
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "compact" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => onViewModeChange("compact")}
                  className="h-8 w-8 p-0"
                  title="Compact"
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "carousel" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => onViewModeChange("carousel")}
                  className="h-8 w-8 p-0"
                  title="Carrousel"
                >
                  <GalleryHorizontal className="h-4 w-4" />
                </Button>
              </div>
            )}

            {onRefresh && (
              <Button variant="outline" size="sm" onClick={onRefresh} aria-label="Actualiser">
                <RefreshCw className="h-4 w-4" />
              </Button>
            )}

          {onExport && (
            <Button variant="outline" size="sm" onClick={onExport}>
              <Download className="h-4 w-4 mr-2" />
              Exporter
            </Button>
          )}

          {onAdd && (
            <Button size="sm" onClick={onAdd}>
              <Plus className="h-4 w-4 mr-2" />
              Ajouter
            </Button>
          )}
        </div>
      </div>
      )}

      {/* Statistiques */}
      {renderStats && renderStats()}

      {/* Barre de recherche et filtres */}
      <Card className="py-1 gap-1">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Recherche */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher..."
                aria-label="Rechercher"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Filtres */}
            <div className="flex flex-wrap gap-2">
              {entityFilters.map((filter) => (
                <Select
                  key={filter.key}
                  value={
                    filter.key === "limit"
                      ? limit.toString()
                      : String(filters[filter.key] ?? "all")
                  }
                  onValueChange={(value) => {
                    if (filter.key === "limit") {
                      onLimitChange(Number(value));
                    } else {
                      onFilterChange({
                        ...filters,
                        [filter.key]: value === "all" ? undefined : value,
                      });
                    }
                  }}
                >
                  <SelectTrigger className="w-[150px]" aria-label={filter.label}>
                    <SelectValue placeholder={filter.label || filter.key} />
                  </SelectTrigger>
                  <SelectContent>
                    {filter.options.map((option: any, index: number) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contenu */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>
              {total} {total > 1 ? "éléments" : "élément"} trouvé
              {total > 1 ? "s" : ""}
            </CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>
                Page {page} sur {totalPages}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div
              className={cn(
                "grid gap-4",
                viewMode === "grid" &&
                  "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
                viewMode === "list" && "grid-cols-1",
                viewMode === "compact" &&
                  "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
              )}
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-3/4" />
                      <div className="flex gap-2">
                        <Skeleton className="h-6 w-16" />
                        <Skeleton className="h-6 w-20" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-10">
              <Typography variant="h4" theme="muted" className="mb-2">
                Aucun résultat trouvé
              </Typography>
              <Typography variant="body-sm" theme="muted">
                Aucun élément ne correspond à vos critères de recherche.
              </Typography>
            </div>
          ) : viewMode === "carousel" ? (
            <div className="relative px-2 py-1">
              <Carousel className="w-full">
                <CarouselContent className="-ml-3">
                  {data.map((item, index) => (
                    <CarouselItem
                      key={(item as any).id || index}
                      className="pl-3 basis-full sm:basis-1/2 lg:basis-1/3"
                    >
                      {renderCard(item, viewMode)}
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <div className="flex justify-end gap-2 mt-4">
                  <CarouselPrevious className="static translate-y-0" />
                  <CarouselNext className="static translate-y-0" />
                </div>
              </Carousel>
            </div>
          ) : (
            <div
              className={cn(
                "grid gap-4",
                viewMode === "grid" && gridColumns(itemsPerView),
                viewMode === "list" && "grid-cols-1",
                viewMode === "compact" && gridColumns(itemsPerView),
              )}
            >
              {data.map((item, index) => (
                <React.Fragment key={(item as any).id || index}>
                  {renderCard(item, viewMode)}
                </React.Fragment>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="text-sm text-muted-foreground whitespace-nowrap">
            Affichage de {(page - 1) * limit + 1} à{" "}
            {Math.min(page * limit, total)} sur {total} éléments
          </div>
          <ListPagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
        </div>
      )}
    </div>
  );
}
