"use client";

import { useEntityDelete } from "@/components/shared/entity-delete-provider";
import { EntityList } from "@/components/shared/entity-list";
import { NotificationCard } from "@/components/entities/notification-card";
import { useEntityList } from "@/hooks/use-entity-list";
import { Notification } from "@/types";
import { useQuery } from "@tanstack/react-query";
import { CardStats } from "@/components/entities/card-stats";
import { AlertTriangle, Bell, BellRing, CheckCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fetchJson } from "@/lib/client/fetch-json";
import type { NotificationStats } from "@/actions/notifications";
import { NOTIFICATION_PRIORITIES, NOTIFICATION_TYPES } from "@/utils/format-labels";
import { toast } from "sonner";

const toOptions = (labels: Record<string, { label: string }>) =>
  Object.entries(labels).map(([value, { label }]) => ({ value, label }));

const NO_STATS: NotificationStats = { total: 0, unread: 0, read: 0, expired: 0, highPriority: 0 };

const AVAILABLE_FILTERS = [
  {
    key: "notification_type",
    label: "Type",
    options: [{ value: "all", label: "Tous les types" }, ...toOptions(NOTIFICATION_TYPES)],
  },
  {
    key: "is_read",
    label: "Statut",
    options: [
      { value: "all", label: "Lues et non lues" },
      { value: "false", label: "Non lues" },
      { value: "true", label: "Lues" },
    ],
  },
  {
    key: "priority",
    label: "Priorité",
    options: [{ value: "all", label: "Toutes priorités" }, ...toOptions(NOTIFICATION_PRIORITIES)],
  },
];

export default function NotificationsPage() {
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
  } = useEntityList<Notification>({
    entityType: "notifications",
    defaultLimit: 20,
  });

  const [markingAll, setMarkingAll] = useState(false);

  const { data: stats = NO_STATS } = useQuery({
    queryKey: ["entity-stats", "notifications"],
    queryFn: () => fetchJson<NotificationStats>("/api/notifications/stats"),
  });

  // Statistiques pour les notifications
  const renderStats = () => {
    const statsData = [
      {
        label: "Total",
        value: stats.total,
        icon: Bell,
        color: "text-blue-600",
        description: "Notifications",
      },
      {
        label: "Non lues",
        value: stats.unread,
        icon: BellRing,
        color: "text-red-600",
        description: "À lire",
      },
      {
        label: "Lues",
        value: stats.read,
        icon: CheckCircle,
        color: "text-green-600",
        description: "Consultées",
      },
      {
        label: "Haute priorité",
        value: stats.highPriority,
        icon: AlertTriangle,
        color: "text-orange-600",
        description: "Urgentes",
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

  const handleMarkAsRead = async (notification: Notification) => {
    try {
      await fetchJson(`/api/notifications/${notification.id}/read`, { method: "PUT" });
      toast.success("Notification marquée comme lue");
      onRefresh();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);
    try {
      await fetchJson("/api/notifications/mark-all-read", { method: "POST" });
      toast.success("Toutes les notifications sont marquées comme lues");
      onRefresh();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* En-tête avec actions globales */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Gestion des Notifications
          </h1>
          <p className="text-muted-foreground">
            Gérez l'ensemble des notifications du système
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={handleMarkAllAsRead}
            disabled={stats.unread === 0 || markingAll}
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Tout marquer comme lu
          </Button>
          <Button onClick={onAdd}>
            <Bell className="h-4 w-4 mr-2" />
            Nouvelle notification
          </Button>
        </div>
      </div>

      {/* Statistiques */}
      {renderStats()}

      {/* Liste des notifications */}
      <EntityList
        title="Notifications"
        description={`${total} notification${total > 1 ? "s" : ""} trouvée${
          total > 1 ? "s" : ""
        }`}
        entityType="notification"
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
        availableFilters={AVAILABLE_FILTERS}
        renderCard={(notification, viewMode) => (
          <NotificationCard
            item={notification}
            viewMode={viewMode}
            onView={onView}
            onEdit={onEdit}
            onMarkAsRead={handleMarkAsRead}
            onDelete={deleteHandler("notification", (n) => `la notification « ${n.title} »`)}
          />
        )}
      />
    </div>
  );
}
