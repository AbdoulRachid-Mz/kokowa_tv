'use client';

import { useState, useCallback, useMemo, useEffect, Dispatch, SetStateAction } from 'react';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getEntities } from '@/actions/entities';
import { EntityType, toPluralEntityType } from '@/lib/entity-utils';
import { useDebounce } from '@/hooks/use-debounce';
import { exportAllPages } from '@/lib/client/export-csv';
import { ViewMode } from '@/types';

export interface UseEntityListProps<T> {
  entityType: EntityType;
  defaultFilters?: any;
  defaultLimit?: number;
  withRelations?: boolean | string[];
  defaultData?: T[];
  useDefaultData?: boolean;
  autoFetch?: boolean;
  apiPath?: string;
}

export interface UseEntityListResult<T> {
  data: T[];
  total: number;
  loading: boolean;
  error: any;
  page: number;
  limit: number;
  searchTerm: string;
  filters: any;
  viewMode: ViewMode;
  setPage: (newPage: number) => void;
  setLimit: (newLimit: number) => void;
  setSearchTerm: (newSearch: string) => void;
  setFilters: (newFilters: any) => void;
  setViewMode: Dispatch<SetStateAction<ViewMode>>;
  onAdd: () => void;
  onEdit: (item: T) => void;
  onView: (item: T) => void;
  onExport: () => Promise<void>;
  onRefresh: () => void;
  onResetFilters: () => void;
  refetch: () => void;
  totalPages: number;
  hasData: boolean;
  isEmpty: boolean;
  canGoPrev: boolean;
  canGoNext: boolean;
  goToPrevPage: () => void;
  goToNextPage: () => void;
  goToFirstPage: () => void;
  goToLastPage: () => void;
}

export function useEntityList<T = any>({
  entityType,
  defaultFilters = {},
  defaultLimit = 20,
  withRelations = true,
  defaultData = [],
  useDefaultData = false,
  autoFetch = true,
  apiPath,
}: UseEntityListProps<T>): UseEntityListResult<T> {
  const router = useRouter();
  const queryClient = useQueryClient();

  // États
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(defaultLimit);
  const [searchTerm, setSearchTerm] = useState('');
  // Une seule requête quand la saisie s'arrête, pas une par lettre
  const debouncedSearch = useDebounce(searchTerm.trim(), 300);
  const [filters, setFilters] = useState<any>(defaultFilters);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Memoiser les filtres pour éviter les re-renders inutiles
  const stableFilters = useMemo(() => filters, [JSON.stringify(filters)]);

  // Mettre à jour les filtres si defaultFilters change
  useEffect(() => {
    setFilters(defaultFilters);
  }, [JSON.stringify(defaultFilters)]);

  // Query key for TanStack Query
  const queryKey = useMemo(() => [
    'entities',
    entityType,
    apiPath || '',
    page,
    limit,
    debouncedSearch,
    stableFilters,
    withRelations
  ], [entityType, apiPath, page, limit, debouncedSearch, stableFilters, withRelations]);

  // Lit une page de la liste avec la recherche et les filtres affichés
  const loadPage = async (page: number, limit: number) => {
    if (apiPath) {
      const queryParams = new URLSearchParams();
      queryParams.set('page', String(page));
      queryParams.set('limit', String(limit));
      if (debouncedSearch) queryParams.set('search', debouncedSearch);
      if (withRelations !== undefined) {
        queryParams.set(
          'with_relations',
          typeof withRelations === 'boolean' ? String(withRelations) : JSON.stringify(withRelations)
        );
      }
      if (stableFilters && typeof stableFilters === 'object') {
        Object.entries(stableFilters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== '') {
            queryParams.set(key, String(value));
          }
        });
      }
      const res = await fetch(`${apiPath}?${queryParams.toString()}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors du chargement des données');
      }
      return await res.json();
    }

    return await getEntities<T>(entityType, {
      page,
      limit,
      search: debouncedSearch,
      filters: stableFilters,
      withRelations,
    });
  };

  // Utiliser TanStack Query avec notre server action ou apiPath
  const { data, isLoading: loading, error } = useQuery({
    queryKey,
    queryFn: async () => {
      if (useDefaultData && defaultData.length > 0 && page === 1) {
        return {
          data: defaultData,
          pagination: {
            page: 1,
            limit: defaultData.length,
            total: defaultData.length,
            totalPages: 1,
          },
        };
      }

      return loadPage(page, limit);
    },
    enabled: autoFetch,
    initialData: useDefaultData && defaultData.length > 0 ? {
      data: defaultData,
      pagination: {
        page: 1,
        limit: defaultData.length,
        total: defaultData.length,
        totalPages: 1,
      },
    } : undefined,
    staleTime: 60 * 1000, // 1 minute
    // Garder la page affichée pendant le chargement de la suivante
    placeholderData: keepPreviousData,
  });

  // Gestionnaires d'événements
  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handleLimitChange = useCallback((newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  }, []);

  const handleSearchChange = useCallback((newSearch: string) => {
    setSearchTerm(newSearch);
    setPage(1);
  }, []);

  const handleFilterChange = useCallback((newFilters: any) => {
    setFilters(newFilters);
    setPage(1);
  }, []);

  const handleAdd = useCallback(() => {
    const pluralType = toPluralEntityType(entityType);
    router.push(`/ad/${pluralType}/create`);
  }, [router, entityType]);

  const handleEdit = useCallback((item: T) => {
    const itemWithId = item as any;
    const pluralType = toPluralEntityType(entityType);
    if (itemWithId.id) {
      router.push(`/ad/${pluralType}/${itemWithId.id}/edit`);
    }
  }, [router, entityType]);

  const handleView = useCallback((item: T) => {
    const itemWithId = item as any;
    const pluralType = toPluralEntityType(entityType);
    if (itemWithId.id) {
      router.push(`/ad/${pluralType}/${itemWithId.id}`);
    }
  }, [router, entityType]);

  const handleExport = async () => {
    try {
      const count = await exportAllPages(toPluralEntityType(entityType), loadPage);
      if (count > 0) toast.success(`${count} ligne${count > 1 ? 's' : ''} exportée${count > 1 ? 's' : ''}`);
      else toast.info('Aucune ligne à exporter');
    } catch (error) {
      console.error("Export :", error);
      toast.error("L'export a échoué. Réessayez.");
    }
  };

  const resetFilters = useCallback(() => {
    setSearchTerm('');
    setFilters(defaultFilters);
    setPage(1);
  }, [defaultFilters]);

  // Toutes les pages de cette liste, et ses compteurs, sont à relire
  const invalidateQuery = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['entities', entityType] });
    queryClient.invalidateQueries({ queryKey: ['entity-stats', entityType] });
  }, [queryClient, entityType]);

  // Valeurs dérivées
  const currentData: T[] = (data?.data as T[]) || [];
  const total = data?.pagination?.total || 0;
  const totalPages = data?.pagination?.totalPages || 1;
  const hasData = currentData.length > 0;
  const isEmpty = !loading && currentData.length === 0;
  const canGoPrev = page > 1;
  const canGoNext = page < totalPages;

  return {
    // Données
    data: currentData,
    total,
    loading,
    error,

    // États
    page,
    limit,
    searchTerm,
    filters,
    viewMode,

    // Setters
    setPage: handlePageChange,
    setLimit: handleLimitChange,
    setSearchTerm: handleSearchChange,
    setFilters: handleFilterChange,
    setViewMode,

    // Actions
    onAdd: handleAdd,
    onEdit: handleEdit,
    onView: handleView,
    onExport: handleExport,
    onRefresh: invalidateQuery,
    onResetFilters: resetFilters,

    // Utilitaires
    refetch: invalidateQuery,
    totalPages,
    hasData,
    isEmpty,
    canGoPrev,
    canGoNext,

    // Navigation
    goToPrevPage: () => canGoPrev && handlePageChange(page - 1),
    goToNextPage: () => canGoNext && handlePageChange(page + 1),
    goToFirstPage: () => handlePageChange(1),
    goToLastPage: () => handlePageChange(totalPages),
  };
}
