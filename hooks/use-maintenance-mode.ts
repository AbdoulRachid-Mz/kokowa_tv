"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/client/fetch-json";

/** Vrai quand le réglage « maintenance_mode » ferme le site aux visiteurs. */
export function useMaintenanceMode(): boolean {
  const { data } = useQuery({
    queryKey: ["app-settings"],
    queryFn: () => fetchJson<{ maintenance_mode?: boolean }>("/api/app-settings?all=true"),
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
  });
  return data?.maintenance_mode === true;
}
