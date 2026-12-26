"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { getMessages } from "@/actions/messages";
import type { MessageFilters } from "@/types";

export function useMessages(filters: MessageFilters = {}) {
  return useInfiniteQuery({
    queryKey: ["messages", "list", filters],
    queryFn: ({ pageParam }) => getMessages({ ...filters, page: pageParam }),
    getNextPageParam: (lastPage, allPages) => {
      const nextPage = allPages.length + 1;
      return nextPage <= lastPage.pagination.totalPages ? nextPage : undefined;
    },
    initialPageParam: 1,
    staleTime: 30_000,
  });
}
