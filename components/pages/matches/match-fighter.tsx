import { Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface MatchFighterProps {
  name: string;
  image?: string | null;
  region?: string | null;
  /** « loser » atténue le nom ; sans résultat, les deux lutteurs s'affichent à égalité. */
  outcome?: "winner" | "loser";
}

export function MatchFighter({ name, image, region, outcome }: MatchFighterProps) {
  return (
    <span className="flex items-center gap-3">
      <Avatar className="size-10">
        <AvatarImage src={image || undefined} alt="" className="object-cover" />
        <AvatarFallback className="bg-primary/10 text-sm text-primary">{name.charAt(0)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate", outcome === "loser" ? "text-muted-foreground" : "font-semibold")}>
          {name}
        </span>
        {region && <span className="block truncate text-xs text-muted-foreground">{region}</span>}
      </span>
      {outcome === "winner" && (
        <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Trophy className="size-4" aria-hidden />
          Vainqueur
        </span>
      )}
    </span>
  );
}
