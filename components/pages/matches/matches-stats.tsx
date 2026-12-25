import type { MatchStatusCounts } from "@/types";
import { cn } from "@/lib/utils";

/** Chiffres clés des combats, sur une seule ligne quelle que soit la largeur. */
export function MatchesStats({ counts }: { counts: MatchStatusCounts }) {
  const items = [
    { label: "Total", value: counts.all },
    { label: "En direct", value: counts.live, highlight: counts.live > 0 },
    { label: "À venir", value: counts.upcoming },
    { label: "Terminés", value: counts.completed },
  ];

  return (
    <dl className="mb-6 grid grid-cols-4 divide-x rounded-xl border bg-card py-3 text-center">
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col-reverse px-1">
          <dt className="truncate text-xs text-muted-foreground sm:text-sm">{item.label}</dt>
          <dd
            className={cn(
              "text-lg font-bold tabular-nums sm:text-2xl",
              item.highlight && "text-red-600 dark:text-red-400",
            )}
          >
            {item.value.toLocaleString("fr-FR")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
