"use client";

// Utilisation de l'app mobile : utilisateurs actifs sur une période au choix.
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertCircle, Download, RefreshCw } from "lucide-react";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import {
  LIVE_REFRESH_S,
  MAX_PERIOD_DAYS,
  niameyDay,
  PERIOD_PRESETS,
  periodDays,
  presetPeriod,
  type Breakdown,
  type PeriodPreset,
  type UsageReport,
} from "@/lib/analytics/periods";
import { downloadLines } from "@/lib/client/export-csv";
import { cn } from "@/lib/utils";

const UsageChart = dynamic(() => import("./usage-chart").then((m) => m.UsageChart), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full" />,
});

const number = new Intl.NumberFormat("fr-FR");
const fullDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const compactDate = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: "UTC" });
const clock = new Intl.DateTimeFormat("fr-FR", { timeStyle: "medium" });
const formatDay = (day: string) => fullDate.format(new Date(`${day}T00:00:00Z`));

const PLATFORM_NAMES: Record<string, string> = { android: "Android", ios: "iPhone / iPad", other: "Autre" };

function countryName(code: string): string {
  if (!code) return "Inconnu";
  try {
    return new Intl.DisplayNames(["fr"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

async function fetchReport(from: string, to: string): Promise<UsageReport> {
  const response = await fetch(`/api/analytics/report?from=${from}&to=${to}`);
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.data) throw new Error(body?.error || "Rapport indisponible pour le moment.");
  return body.data;
}

function exportReport(report: UsageReport) {
  downloadLines(`utilisation-app-${report.from}-${report.to}`, [
    ["Date", "Utilisateurs actifs", "Nouveaux utilisateurs", "Ouvertures"],
    ...report.daily.map((d) => [d.date, d.users, d.newUsers, d.opens]),
    [],
    [`Utilisateurs uniques du ${report.from} au ${report.to}`, report.current.users],
    ["Nouveaux utilisateurs", report.current.newUsers],
    ["Ouvertures", report.current.opens],
  ]);
}

export default function AppAnalyticsPage() {
  const today = niameyDay();
  const [preset, setPreset] = useState<PeriodPreset | null>("month");
  const [dates, setDates] = useState(() => presetPeriod("month"));
  // Une période toute faite suit le jour courant, même si la page reste ouverte après minuit
  const { from, to } = preset ? presetPeriod(preset, today) : dates;

  const isValid = Boolean(from && to && from <= to && to <= today && periodDays(from, to) <= MAX_PERIOD_DAYS);
  const isLive = isValid && to === today;
  const { data, dataUpdatedAt, error, isPlaceholderData, refetch } = useQuery({
    queryKey: ["app-analytics", from, to],
    queryFn: () => fetchReport(from, to),
    enabled: isValid,
    placeholderData: keepPreviousData,
    // En pause quand l'onglet est caché, puis rattrapé au retour
    refetchInterval: isLive && LIVE_REFRESH_S * 1000,
    refetchOnWindowFocus: isLive && "always",
    refetchOnReconnect: isLive && "always",
  });
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const choosePreset = (id: PeriodPreset) => {
    setPreset(id);
  };
  const chooseDate = (key: "from" | "to", value: string) => {
    setPreset(null);
    setDates({ from, to, [key]: value });
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 md:space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl space-y-1">
          <h1 className="text-xl font-bold sm:text-2xl">Utilisation de l&apos;app</h1>
          <Typography variant="body-sm" theme="muted">
            Personnes qui ouvrent l&apos;application mobile. Un utilisateur = un téléphone, compté une seule fois par période.
          </Typography>
          {isLive && data && !isPlaceholderData && <LiveBadge updatedAt={dataUpdatedAt} interrupted={Boolean(error)} />}
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
          <Button variant="outline" onClick={refresh} disabled={refreshing || !isValid}>
            <RefreshCw className={cn(refreshing && "animate-spin")} aria-hidden />
            Actualiser
          </Button>
          <Button onClick={() => data && exportReport(data)} disabled={!data || isPlaceholderData || !isValid}>
            <Download aria-hidden />
            Exporter
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:flex md:flex-wrap" role="group" aria-label="Période">
          {PERIOD_PRESETS.map(({ id, label }) => (
            <Button
              key={id}
              size="sm"
              variant={preset === id ? "default" : "outline"}
              aria-pressed={preset === id}
              onClick={() => choosePreset(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 xl:w-80 xl:shrink-0">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="analytics-from">Du</Label>
            <Input id="analytics-from" type="date" value={from} max={to || today} onChange={(e) => chooseDate("from", e.target.value)} />
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="analytics-to">Au</Label>
            <Input id="analytics-to" type="date" value={to} min={from} max={today} onChange={(e) => chooseDate("to", e.target.value)} />
          </div>
        </div>
      </div>

      {!isValid && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Choisissez une date de début avant la date de fin, sans dépasser aujourd&apos;hui ni deux ans.
          </AlertDescription>
        </Alert>
      )}
      {isValid && error && !data && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{(error as Error).message}</AlertDescription>
        </Alert>
      )}

      {isValid && (data ? <Report report={data} stale={isPlaceholderData} today={today} /> : !error && <ReportSkeleton />)}
    </div>
  );
}

function LiveBadge({ updatedAt, interrupted }: { updatedAt: number; interrupted: boolean }) {
  return (
    <p className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
      <span className="relative flex size-2" aria-hidden>
        {!interrupted && (
          <span className="absolute inline-flex size-full rounded-full bg-green-500 opacity-75 motion-safe:animate-ping" />
        )}
        <span className={cn("relative inline-flex size-2 rounded-full", interrupted ? "bg-orange-500" : "bg-green-500")} />
      </span>
      <span>
        <span className="font-medium text-foreground">{interrupted ? "Connexion interrompue" : "En temps réel"}</span>
        {" · "}mis à jour à {clock.format(updatedAt)}
      </span>
    </p>
  );
}

function Report({ report, stale, today }: { report: UsageReport; stale: boolean; today: string }) {
  const { current, previous, now } = report;
  const days = report.daily.length;
  const periodKey = `${report.from}:${report.to}`;
  const rows = useMemo(() => [...report.daily].reverse(), [report.daily]);

  return (
    <div className={cn("space-y-4 transition-opacity md:space-y-6", stale && "opacity-50")} aria-busy={stale}>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile label="Utilisateurs actifs" value={current.users} previous={previous.users} periodKey={periodKey} />
        <Tile label="Nouveaux utilisateurs" value={current.newUsers} previous={previous.newUsers} periodKey={periodKey} />
        <Tile label="Ouvertures de l'app" value={current.opens} previous={previous.opens} periodKey={periodKey} />
        <Tile label="Connectés à un compte" value={current.loggedInUsers} previous={previous.loggedInUsers} periodKey={periodKey} />
      </div>
      <Typography variant="body-sm" theme="muted">
        Du {formatDay(report.from)} au {formatDay(report.to)}
        {previous.opens > 0 && (days === 1 ? ", comparé à la veille" : `, comparé aux ${days} jours précédents`)}.
      </Typography>

      <Card>
        <CardHeader>
          <CardTitle>Utilisateurs actifs par jour</CardTitle>
          <CardDescription>
            <dl className="flex flex-wrap gap-x-5 gap-y-1">
              {(
                [
                  ["Aujourd'hui", now.day],
                  ["7 derniers jours", now.week],
                  ["30 derniers jours", now.month],
                  ["Téléphones depuis le début", now.installs],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex gap-1.5">
                  <dt>{label}</dt>
                  <dd className="font-medium text-foreground"><AnimatedNumber value={value} trendKey={today} /></dd>
                </div>
              ))}
            </dl>
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          {current.users > 0 ? (
            <UsageChart daily={report.daily} />
          ) : (
            <div className="h-72 flex items-center justify-center text-center">
              <Typography theme="muted">Aucune ouverture de l&apos;app enregistrée sur cette période.</Typography>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 xl:grid-cols-3">
        <BreakdownCard title="Téléphones" items={report.platforms} total={current.users} label={(n) => PLATFORM_NAMES[n] ?? n} />
        <BreakdownCard title="Versions de l'app" items={report.versions} total={current.users} label={(n) => n || "Inconnue"} />
        <BreakdownCard title="Pays" items={report.countries} total={current.users} label={countryName} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Détail par jour</CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          <div className="max-h-96 overflow-auto" tabIndex={0} role="region" aria-label="Détail par jour">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="py-2 pr-2 text-left font-medium sm:pr-4">Jour</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium sm:px-4">Actifs</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium sm:px-4">Nouveaux</th>
                  <th scope="col" className="py-2 pl-2 text-right font-medium sm:pl-4">Ouvertures</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {rows.map((d) => (
                  <tr key={d.date} className="border-b last:border-0">
                    <td className="py-2 pr-2 sm:pr-4">
                      <span className="sm:hidden">{compactDate.format(new Date(`${d.date}T00:00:00Z`))}</span>
                      <span className="hidden sm:inline">{formatDay(d.date)}</span>
                    </td>
                    <td className="px-2 py-2 text-right sm:px-4"><DayCount value={d.users} live={d.date === today} /></td>
                    <td className="px-2 py-2 text-right sm:px-4"><DayCount value={d.newUsers} live={d.date === today} /></td>
                    <td className="py-2 pl-2 text-right sm:pl-4"><DayCount value={d.opens} live={d.date === today} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** Seule la ligne d'aujourd'hui bouge : inutile d'animer les jours passés. */
function DayCount({ value, live }: { value: number; live: boolean }) {
  return live ? <AnimatedNumber value={value} className="justify-end" /> : number.format(value);
}

function Tile({ label, value, previous, periodKey }: {
  label: string;
  value: number;
  previous: number;
  periodKey: string;
}) {
  // Sans période précédente, un pourcentage n'aurait pas de sens
  const change = previous > 0 ? Math.round(((value - previous) / previous) * 100) : null;
  return (
    <Card className="py-4">
      <CardContent className="flex h-full flex-col gap-1 px-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-auto text-2xl font-semibold sm:text-3xl">
          <AnimatedNumber value={value} trendKey={periodKey} />
        </p>
        <p className="text-xs text-muted-foreground">
          {change === null
            ? "Pas de période précédente"
            : `${change > 0 ? "+" : change < 0 ? "−" : ""}${number.format(Math.abs(change))} % (avant : ${number.format(previous)})`}
        </p>
      </CardContent>
    </Card>
  );
}

const MAX_BREAKDOWN_ROWS = 6;

function BreakdownCard({ title, items, total, label }: {
  title: string;
  items: Breakdown[];
  total: number;
  label: (name: string) => string;
}) {
  const shown = items.slice(0, MAX_BREAKDOWN_ROWS).map((i) => ({ name: label(i.name), users: i.users }));
  const rest = items.slice(MAX_BREAKDOWN_ROWS).reduce((sum, i) => sum + i.users, 0);
  if (rest > 0) shown.push({ name: "Autres", users: rest });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {shown.length === 0 && <Typography variant="body-sm" theme="muted">Aucune donnée</Typography>}
        {shown.map(({ name, users }) => {
          const share = total > 0 ? (users / total) * 100 : 0;
          return (
            <div key={name} className="space-y-1">
              <div className="flex justify-between gap-4 text-sm">
                <span className="truncate">{name}</span>
                <span className="tabular-nums shrink-0">
                  <AnimatedNumber value={users} /> <span className="text-muted-foreground">({Math.round(share)} %)</span>
                </span>
              </div>
              <div className="h-2 rounded bg-muted">
                <div
                  className="h-2 rounded bg-[#257de0] transition-[width] duration-700 motion-reduce:transition-none dark:bg-[#338ced]"
                  style={{ width: `${share}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-4 md:space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
