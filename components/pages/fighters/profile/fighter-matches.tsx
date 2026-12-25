"use client";

import Link from "next/link";
import { Swords, Target, Trophy } from "lucide-react";
import { Typography } from "@/components/ui/typography";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMatchStatus } from "@/utils/format-labels";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface FighterMatchesProps {
  matches: any[];
  loading: boolean;
  fighterId: number;
}

const LIVE_STATUSES = ["live", "round_break", "reclamation"];

function ResultBadge({ match, fighterId }: { match: any; fighterId: number }) {
  if (match.status !== "completed") {
    return <Badge variant="outline">{formatMatchStatus(match.status)}</Badge>;
  }
  if (match.result?.winnerId === fighterId) {
    return (
      <Badge className="border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
        <Trophy aria-hidden="true" />
        Victoire
      </Badge>
    );
  }
  if (match.result?.loserId === fighterId) {
    return (
      <Badge className="border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400">
        Défaite
      </Badge>
    );
  }
  return <Badge variant="outline">Sans vainqueur</Badge>;
}

function MatchRow({ match, fighterId }: { match: any; fighterId: number }) {
  const { fighter1, fighter2 } = match.fighters ?? {};
  const opponent = fighter1?.id === fighterId ? fighter2 : fighter1;
  const name = [opponent?.firstName, opponent?.lastName].filter(Boolean).join(" ");

  return (
    <li>
      <Link
        href={`/matches/${match.id}`}
        className="flex items-center justify-between gap-3 rounded-lg border p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span className="min-w-0">
          <span className="block font-medium">
            <span className="text-muted-foreground">contre </span>
            {name || "adversaire à désigner"}
          </span>
          {opponent?.regionName && (
            <span className="block truncate text-sm text-muted-foreground">
              {opponent.regionName}
            </span>
          )}
        </span>
        <ResultBadge match={match} fighterId={fighterId} />
      </Link>
    </li>
  );
}

export function FighterMatches({ matches, loading, fighterId }: FighterMatchesProps) {
  const all = matches ?? [];
  const tabs = [
    { value: "all", label: "Tous", items: all },
    { value: "upcoming", label: "À venir", items: all.filter((m) => m.status === "scheduled") },
    { value: "completed", label: "Terminés", items: all.filter((m) => m.status === "completed") },
    { value: "live", label: "En direct", items: all.filter((m) => LIVE_STATUSES.includes(m.status)) },
  ].filter((tab) => tab.value === "all" || tab.items.length > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Swords className="h-5 w-5 text-primary" aria-hidden="true" />
          Combats de sa dernière édition
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-18 rounded-lg" />
            ))}
          </div>
        ) : all.length === 0 ? (
          <div className="py-8 text-center">
            <Target className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30" aria-hidden="true" />
            <Typography variant="body-base" theme="muted">
              Aucun combat enregistré pour le moment
            </Typography>
          </div>
        ) : (
          <Tabs defaultValue="all">
            <TabsList className="mb-4">
              {tabs.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label} ({tab.items.length})
                </TabsTrigger>
              ))}
            </TabsList>
            {tabs.map((tab) => (
              <TabsContent key={tab.value} value={tab.value}>
                <ul className="space-y-3">
                  {tab.items.map((match) => (
                    <MatchRow key={match.id} match={match} fighterId={fighterId} />
                  ))}
                </ul>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
