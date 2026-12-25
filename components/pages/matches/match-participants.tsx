"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Match } from "@/types";

interface ParticipantProps {
  fighter: Match["fighter1"];
  regionName?: string;
  isWinner: boolean;
}

function Participant({ fighter, regionName, isWinner }: ParticipantProps) {
  const name = fighter ? `${fighter.first_name} ${fighter.last_name}` : "À déterminer";

  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col items-center gap-3 rounded-xl border p-4 text-center sm:p-6",
        isWinner && "border-emerald-500/40 bg-emerald-500/10",
      )}
    >
      <Avatar className="h-20 w-20 sm:h-24 sm:w-24">
        <AvatarImage src={fighter?.profile_image || undefined} alt="" className="object-cover" />
        <AvatarFallback className="bg-primary/10 text-2xl text-primary">
          {fighter?.first_name?.charAt(0) || "?"}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 max-w-full">
        <p className="font-semibold break-words sm:text-lg">{name}</p>
        {fighter?.nickname && (
          <p className="text-sm text-muted-foreground italic">« {fighter.nickname} »</p>
        )}
        {regionName && <p className="text-sm text-muted-foreground">{regionName}</p>}
      </div>

      {isWinner && (
        <Badge className="border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
          <Trophy aria-hidden="true" />
          Vainqueur
        </Badge>
      )}

      {fighter && (
        <Button variant="outline" size="sm" className="mt-auto" asChild>
          <Link href={`/fighters/${fighter.id}`} aria-label={`Voir le profil de ${name}`}>
            Voir le profil
          </Link>
        </Button>
      )}
    </div>
  );
}

export function MatchParticipants({ match }: { match: Match }) {
  const { region1, region2 } = match.sub_group ?? {};
  // L'ordre des régions du groupe ne suit pas toujours celui des lutteurs
  const regionOf = (fighter: Match["fighter1"], fallback: typeof region1) =>
    ([region1, region2].find((region) => region && region.id === fighter?.region_id) ?? fallback)?.name;
  const winnerId = match.winner_fighter_id;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lutteurs</CardTitle>
      </CardHeader>
      <CardContent className="flex items-stretch gap-2 px-3 sm:gap-4 sm:px-6">
        <Participant
          fighter={match.fighter1}
          regionName={regionOf(match.fighter1, region1)}
          isWinner={!!winnerId && winnerId === match.fighter1_id}
        />
        <span className="self-center text-sm font-bold text-primary">VS</span>
        <Participant
          fighter={match.fighter2}
          regionName={regionOf(match.fighter2, region2)}
          isWinner={!!winnerId && winnerId === match.fighter2_id}
        />
      </CardContent>
    </Card>
  );
}
