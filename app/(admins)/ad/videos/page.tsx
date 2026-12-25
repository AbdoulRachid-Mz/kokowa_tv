"use client";

import { useEntityDelete } from "@/components/shared/entity-delete-provider";
import { EntityList } from "@/components/shared/entity-list";
import { VideoCard } from "@/components/entities/video-card";
import { useEntityList } from "@/hooks/use-entity-list";
import { Video } from "@/types";
import { CardStats } from "@/components/entities/card-stats";
import { Award, Eye, Heart, Video as VideoIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/client/fetch-json";
import type { VideoTotals } from "@/actions/videos";

const NO_STATS: VideoTotals = {
  total: 0,
  live: 0,
  featured: 0,
  totalViews: 0,
  totalLikes: 0,
  avgViews: 0,
};

export default function VideosPage() {
  const { deleteHandler } = useEntityDelete();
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
    onAdd,
    onEdit,
    onView,
    onExport,
    onRefresh,
  } = useEntityList<Video>({
    entityType: "videos",
    defaultLimit: 20,
  });

  const { data: stats = NO_STATS } = useQuery({
    queryKey: ["entity-stats", "videos"],
    queryFn: () => fetchJson<VideoTotals>("/api/videos/stats"),
  });

  // Formater les grands nombres
  const formatLargeNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  // Statistiques pour les vidéos
  const renderStats = () => {
    const statsData = [
      {
        label: "Total Vidéos",
        value: stats.total,
        icon: VideoIcon,
        color: "text-blue-600",
        description: `${stats.live} en direct`,
      },
      {
        label: "Total des vues",
        value: formatLargeNumber(stats.totalViews),
        icon: Eye,
        color: "text-green-600",
        description: `${stats.avgViews} en moyenne`,
      },
      {
        label: "Mentions J'aime",
        value: formatLargeNumber(stats.totalLikes),
        icon: Heart,
        color: "text-red-600",
        description: "Engagement",
      },
      {
        label: "En Vedette",
        value: stats.featured,
        icon: Award,
        color: "text-yellow-600",
        description: "Vidéos mises en avant",
      },
    ];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {statsData.map((stat, index) => (
          <CardStats key={index} {...stat} />
        ))}
      </div>
    );
  };

  // Filtres disponibles pour les vidéos
  const availableFilters = [
    {
      key: "type",
      label: "Plateforme",
      options: [
        { value: "all", label: "Toutes" },
        { value: "youtube", label: "YouTube" },
        { value: "facebook", label: "Facebook" },
        { value: "tiktok", label: "TikTok" },
        { value: "vimeo", label: "Vimeo" },
        { value: "upload", label: "Fichier envoyé" },
        { value: "rtmp", label: "Flux en direct" },
      ],
    },
  ];

  return (
    <EntityList
      title="Gestion des Vidéos"
      description="Gérez l'ensemble des vidéos et contenus vidéo"
      entityType="video"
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
      onAdd={onAdd}
      onExport={onExport}
      onRefresh={onRefresh}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      renderStats={renderStats}
      availableFilters={availableFilters}
      renderCard={(video, viewMode) => (
        <VideoCard
          item={video}
          viewMode={viewMode}
          onEdit={onEdit}
          onView={onView}
          onDelete={deleteHandler("video", (v) => `la vidéo « ${v.title} »`)}
        />
      )}
    />
  );
}