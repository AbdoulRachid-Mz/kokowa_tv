"use client";

import { useQuery } from "@tanstack/react-query";
import { getUserStats } from "@/actions/users";
import { UserCard } from "@/components/entities/entity-cards";
import { EntityList } from "@/components/shared/entity-list";
import { useEntityList } from "@/hooks/use-entity-list";
import type { User } from "@/types";

export default function UsersPage() {
  const list = useEntityList<User>({ entityType: "users" });

  return (
    <EntityList
      title="Utilisateurs"
      description="Comptes créés sur le site et dans l'application"
      entityType="user"
      data={list.data}
      total={list.total}
      loading={list.loading}
      page={list.page}
      limit={list.limit}
      onPageChange={list.setPage}
      onLimitChange={list.setLimit}
      searchTerm={list.searchTerm}
      onSearchChange={list.setSearchTerm}
      filters={list.filters}
      onFilterChange={list.setFilters}
      onExport={list.onExport}
      onRefresh={list.onRefresh}
      viewMode={list.viewMode}
      onViewModeChange={list.setViewMode}
      renderStats={() => <UserStats />}
      renderCard={(user, viewMode) => <UserCard user={user} viewMode={viewMode} onView={list.onView} />}
    />
  );
}

/** Totaux de tous les comptes, et non de la seule page affichée. */
function UserStats() {
  const { data } = useQuery({ queryKey: ["user-stats"], queryFn: () => getUserStats() });
  const stats = [
    ["Comptes", data?.total_users],
    ["Actifs", data?.active_users],
    ["E-mails vérifiés", data?.verified_users],
    ["Administrateurs", data?.admin_count],
  ] as const;

  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {stats.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse justify-end rounded-xl border bg-card p-4">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-semibold">{value?.toLocaleString("fr-FR") ?? "–"}</dd>
        </div>
      ))}
    </dl>
  );
}
