import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface ListPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** Première page, voisines de la page courante, dernière page ; `null` marque un saut. */
export function visiblePages(page: number, totalPages: number): (number | null)[] {
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
  return pages.flatMap((p, index) => (index > 0 && p - pages[index - 1] > 1 ? [null, p] : [p]));
}

export function ListPagination({ page, totalPages, onPageChange }: ListPaginationProps) {
  if (totalPages <= 1) return null;

  const link = (target: number) => ({
    href: "#",
    onClick: (event: React.MouseEvent) => {
      event.preventDefault();
      if (target >= 1 && target <= totalPages && target !== page) onPageChange(target);
    },
  });
  const disabled = "pointer-events-none opacity-50";

  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            {...link(page - 1)}
            aria-disabled={page <= 1}
            className={page <= 1 ? disabled : undefined}
          />
        </PaginationItem>
        {visiblePages(page, totalPages).map((p, index) => (
          <PaginationItem key={p ?? `saut-${index}`}>
            {p === null ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink {...link(p)} isActive={p === page}>
                {p}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext
            {...link(page + 1)}
            aria-disabled={page >= totalPages}
            className={page >= totalPages ? disabled : undefined}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
