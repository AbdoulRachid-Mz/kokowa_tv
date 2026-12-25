"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getMatches } from "@/actions/matches";
import { fetchJson } from "@/lib/client/fetch-json";
import type { Match, MatchFilters, MatchStatusCounts } from "@/types";

interface MatchesResponse {
  data: Match[];
  pagination: { totalPages: number };
  status_counts?: MatchStatusCounts;
}

const NO_COUNTS: MatchStatusCounts = { all: 0, live: 0, upcoming: 0, completed: 0 };

export function useMatches(filters: MatchFilters) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }

  const { data, isPending, isPlaceholderData, error, refetch } = useQuery({
    queryKey: ["matches", search.toString()],
    queryFn: () => fetchJson<MatchesResponse>(`/api/matches?${search}`),
    // La liste reste affichée pendant un changement d'onglet ou de page
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    // Pendant un direct, la liste se met à jour seule
    refetchInterval: (query) => (query.state.data?.status_counts?.live ? 60_000 : false),
  });

  return {
    matches: data?.data ?? [],
    counts: data?.status_counts ?? NO_COUNTS,
    totalPages: data?.pagination.totalPages ?? 1,
    isLoading: isPending,
    isRefreshing: isPlaceholderData,
    error,
    refetch,
  };
}

export function useLiveMatches({ limit = 10 }: { limit?: number } = {}) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["liveMatches", { limit }],
    queryFn: () => getMatches({ status_group: "live", limit }),
    staleTime: 30_000,
  });

  return { matches: data?.data ?? [], isLoading, error, refetch };
}
