import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { Match } from "@/types";
import { formatMatchStatus } from "@/utils/format-labels";
import { MatchFighter } from "./match-fighter";

const LIVE = ["live", "round_break", "reclamation"];

export function MatchCard({ match }: { match: Match }) {
  const { sub_group: subGroup } = match;
  const phase = subGroup?.group?.phase;
  const isLive = LIVE.includes(match.status);
  const isDraw = match.status === "completed" && match.match_result === "draw";
  const context = [
    subGroup?.region1 && subGroup.region2 && `${subGroup.region1.name} – ${subGroup.region2.name}`,
    phase?.name,
  ].filter(Boolean);

  const fighter = (person: Match["fighter1"]) => (
    <MatchFighter
      name={person ? `${person.first_name} ${person.last_name}` : "À déterminer"}
      image={person?.profile_image}
      outcome={
        person && match.winner_fighter_id
          ? match.winner_fighter_id === person.id
            ? "winner"
            : "loser"
          : undefined
      }
    />
  );

  return (
    <Link
      href={`/matches/${match.id}`}
      className="flex h-full flex-col gap-3 rounded-xl border bg-card p-4 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium">
          {match.match_number ? `Combat ${match.match_number}` : "Combat"}
          {match.start_time && (
            <span className="font-normal text-muted-foreground"> à {match.start_time.slice(0, 5)}</span>
          )}
        </span>
        <Badge variant={isLive ? "destructive" : "secondary"}>
          {isDraw ? "Match nul" : formatMatchStatus(match.status)}
        </Badge>
      </span>
      {fighter(match.fighter1)}
      {fighter(match.fighter2)}
      {context.length > 0 && (
        <span className="mt-auto border-t pt-3 text-xs text-muted-foreground">{context.join(" · ")}</span>
      )}
    </Link>
  );
}
