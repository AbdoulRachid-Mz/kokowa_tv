"use client";

import { useQuery } from "@tanstack/react-query";
import { Award, EyeOff, Medal, Trophy } from "lucide-react";
import { useEntityDelete } from "@/components/shared/entity-delete-provider";
import { EntityList } from "@/components/shared/entity-list";
import { ArchiveAchievementCard } from "@/components/entities/archive-card";
import { CardStats } from "@/components/entities/card-stats";
import { useEntityList } from "@/hooks/use-entity-list";
import { fetchJson } from "@/lib/client/fetch-json";
import type { AchievementStats } from "@/actions/archives";
import type { ArchiveFighterAchievement } from "@/types";
import { useRouter } from "next/navigation";

export default function ArchivesPage() {
  const { deleteHandler } = useEntityDelete();
  const router = useRouter();
  const {
    data,
    total,
    loading,
    page,
    limit,
    searchTerm,
    filters,
    viewMode,
    setPage,
    setLimit,
    setSearchTerm,
    setFilters,
    setViewMode,
    onExport,
    onRefresh,
  } = useEntityList<ArchiveFighterAchievement>({
    entityType: "archives",
    withRelations: ['fighter', 'region', 'edition'],
  });

  const handleCreate = () => {
    router.push("/ad/achievements/create");
  };

  const { data: stats } = useQuery({
    queryKey: ["entity-stats", "archives"],
    queryFn: () => fetchJson<AchievementStats>("/api/archives/stats"),
  });

  const availableFilters = [
    {
      key: "year",
      label: "Année",
      options: [
        { value: "all", label: "Toutes années" },
        ...(stats?.by_year ?? []).map(({ year }) => ({ value: String(year), label: String(year) })),
      ],
    },
  ];

  const renderStats = () => {
    const statsList = [
      {
        label: "Total palmarès",
        value: stats?.total ?? 0,
        icon: Trophy,
        color: "text-gray-600",
        description: "Titres et distinctions",
      },
      {
        label: "1ères places",
        value: stats?.first ?? 0,
        icon: Medal,
        color: "text-yellow-600",
        description: "Vainqueurs et distinctions",
      },
      {
        label: "2èmes et 3èmes places",
        value: (stats?.second ?? 0) + (stats?.third ?? 0),
        icon: Award,
        color: "text-blue-600",
        description: "Autres podiums",
      },
      {
        label: "Masqués",
        value: stats?.hidden ?? 0,
        icon: EyeOff,
        color: "text-red-600",
        description: "Invisibles sur le site",
      },
    ];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsList.map((stat, index) => (
          <CardStats key={index} {...stat} />
        ))}
      </div>
    );
  };

  return (
    <EntityList
      title="Palmarès"
      description="Consultez et gérez les palmarès des lutteurs"
      entityType="archive"
      data={data}
      total={total}
      loading={loading}
      page={page}
      limit={limit}
      onPageChange={setPage}
      onLimitChange={setLimit}
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      filters={filters}
      onFilterChange={setFilters}
      onAdd={handleCreate}
      onExport={onExport}
      onRefresh={onRefresh}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      renderStats={renderStats}
      availableFilters={availableFilters}
      renderCard={(archive, viewMode) => (
        <ArchiveAchievementCard
          item={archive}
          viewMode={viewMode}
          onEdit={() => router.push(`/ad/achievements/${archive.id}/edit`)}
          onView={() => router.push(`/ad/achievements/${archive.id}`)}
          onDelete={deleteHandler("archive", (a) => `le palmarès « ${a.title} »`)}
        />
      )}
    />
  );
}