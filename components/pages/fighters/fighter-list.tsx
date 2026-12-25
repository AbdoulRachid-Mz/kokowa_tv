"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Trophy } from "lucide-react";
import { EmptyState } from "@/components/pages/shared/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { plural } from "@/lib/editions/format";
import type { PublicFighter } from "@/lib/server/public-pages";

const PAGE_SIZE = 24;

/** « Hàrouna » et « harouna » se valent. */
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function FighterList({ fighters }: { fighters: PublicFighter[] }) {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("all");
  const [championsOnly, setChampionsOnly] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const regions = useMemo(
    () =>
      [...new Set(fighters.map((fighter) => fighter.region).filter((name): name is string => !!name))].sort(
        (a, b) => a.localeCompare(b, "fr"),
      ),
    [fighters],
  );

  const results = useMemo(() => {
    const words = normalize(search).split(/\s+/).filter(Boolean);
    return fighters.filter((fighter) => {
      if (region !== "all" && fighter.region !== region) return false;
      if (championsOnly && !fighter.isChampion) return false;
      const text = normalize(`${fighter.name} ${fighter.nickname ?? ""}`);
      return words.every((word) => text.includes(word));
    });
  }, [fighters, search, region, championsOnly]);

  const isFiltered = search.trim() !== "" || region !== "all" || championsOnly;
  const restart = () => setVisible(PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              restart();
            }}
            placeholder="Nom ou surnom"
            aria-label="Rechercher un lutteur"
            className="pl-9"
          />
        </div>
        <div className="flex gap-3">
          <Select
            value={region}
            onValueChange={(value) => {
              setRegion(value);
              restart();
            }}
          >
            <SelectTrigger className="flex-1 sm:w-48" aria-label="Région">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les régions</SelectItem>
              {regions.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant={championsOnly ? "default" : "outline"}
            aria-pressed={championsOnly}
            onClick={() => {
              setChampionsOnly((value) => !value);
              restart();
            }}
          >
            <Trophy aria-hidden />
            Champions
          </Button>
        </div>
      </div>

      <div className="flex min-h-8 items-center justify-between gap-3 text-sm text-muted-foreground">
        <p aria-live="polite">{plural(results.length, "lutteur")}</p>
        {isFiltered && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setRegion("all");
              setChampionsOnly(false);
              restart();
            }}
          >
            Effacer les filtres
          </Button>
        )}
      </div>

      {results.length === 0 ? (
        <EmptyState>Aucun lutteur ne correspond à votre recherche.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.slice(0, visible).map((fighter) => (
            <li key={fighter.id}>
              <FighterRow fighter={fighter} />
            </li>
          ))}
        </ul>
      )}

      {results.length > visible && (
        <div className="flex justify-center">
          <Button type="button" variant="outline" onClick={() => setVisible((count) => count + PAGE_SIZE)}>
            Afficher plus de lutteurs
          </Button>
        </div>
      )}
    </div>
  );
}

function FighterRow({ fighter }: { fighter: PublicFighter }) {
  const details = [fighter.region, fighter.wins > 0 && plural(fighter.wins, "victoire")].filter(Boolean);
  return (
    <Link
      href={`/fighters/${fighter.id}`}
      className="flex h-full items-center gap-3 rounded-xl border bg-card p-3 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Avatar className="size-14">
        <AvatarImage src={fighter.image ?? undefined} alt="" loading="lazy" className="object-cover" />
        <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">
          {fighter.name.charAt(0)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-semibold">{fighter.name}</span>
          {fighter.isChampion && (
            <>
              <Trophy className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
              <span className="sr-only">, champion</span>
            </>
          )}
        </span>
        {fighter.nickname && (
          <span className="block truncate text-sm text-muted-foreground">« {fighter.nickname} »</span>
        )}
        <span className="block truncate text-sm text-muted-foreground">{details.join(" · ")}</span>
      </span>
    </Link>
  );
}
