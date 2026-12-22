"use client";

// Utilisation de l'app mobile : utilisateurs actifs sur une période au choix.
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertCircle, Download, RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import {
  MAX_PERIOD_DAYS,
  niameyDay,
  PERIOD_PRESETS,
  periodDays,
  presetPeriod,
  type Breakdown,
  type PeriodPreset,
  type UsageReport,
} from "@/lib/analytics/periods";
import { cn } from "@/lib/utils";

const UsageChart = dynamic(() => import("./usage-chart").then((m) => m.UsageChart), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full" />,
});

const number = new Intl.NumberFormat("fr-FR");
const fullDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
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

function downloadCsv(report: UsageReport) {
  const lines = [
    ["Date", "Utilisateurs actifs", "Nouveaux utilisateurs", "Ouvertures"],
    ...report.daily.map((d) => [d.date, d.users, d.newUsers, d.opens]),
    [],
    [`Utilisateurs uniques du ${report.from} au ${report.to}`, report.current.users],
    ["Nouveaux utilisateurs", report.current.newUsers],
    ["Ouvertures", report.current.opens],
  ];
  // BOM et point-virgule : ouverture directe dans Excel en français
  const csv = "\uFEFF" + lines.map((line) => line.join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `utilisation-app-${report.from}-${report.to}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AppAnalyticsPage() {
  const today = niameyDay();
  const [preset, setPreset] = useState<PeriodPreset | null>("month");
  const [period, setPeriod] = useState(() => presetPeriod("month"));
  const { from, to } = period;

  const isValid = Boolean(from && to && from <= to && to <= today && periodDays(from, to) <= MAX_PERIOD_DAYS);
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ["app-analytics", from, to],
    queryFn: () => fetchReport(from, to),
    enabled: isValid,
    placeholderData: keepPreviousData,
  });

  const choosePreset = (id: PeriodPreset) => {
    setPreset(id);
    setPeriod(presetPeriod(id));
  };
  const chooseDate = (key: "from" | "to", value: string) => {
    setPreset(null);
    setPeriod((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Typography variant="h2" weight="bold">Utilisation de l&apos;app</Typography>
          <Typography variant="body-sm" theme="muted">
            Personnes qui ouvrent l&apos;application mobile. Un utilisateur = un téléphone, compté une seule fois par période.
          </Typography>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching || !isValid}>
            <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
            Actualiser
          </Button>
          <Button onClick={() => data && downloadCsv(data)} disabled={!data || isPlaceholderData || !isValid}>
            <Download className="h-4 w-4 mr-2" />
            Exporter (Excel)
          </Button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Période">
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
        <div className="flex gap-3">
          <div className="space-y-1">
            <Label htmlFor="analytics-from">Du</Label>
            <Input id="analytics-from" type="date" value={from} max={to || today} onChange={(e) => chooseDate("from", e.target.value)} />
          </div>
          <div className="space-y-1">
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
      {isValid && error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{(error as Error).message}</AlertDescription>
        </Alert>
      )}

      {isValid && !error && (data ? <Report report={data} stale={isPlaceholderData} /> : <ReportSkeleton />)}
    </div>
  );
}

function Report({ report, stale }: { report: UsageReport; stale: boolean }) {
  const { current, previous, now } = report;
  const days = report.daily.length;
  const rows = useMemo(() => [...report.daily].reverse(), [report.daily]);

  return (
    <div className={cn("space-y-6 transition-opacity", stale && "opacity-50")} aria-busy={stale}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile label="Utilisateurs actifs" value={current.users} previous={previous.users} />
        <Tile label="Nouveaux utilisateurs" value={current.newUsers} previous={previous.newUsers} />
        <Tile label="Ouvertures de l'app" value={current.opens} previous={previous.opens} />
        <Tile label="Utilisateurs connectés à un compte" value={current.loggedInUsers} previous={previous.loggedInUsers} />
      </div>
      <Typography variant="body-sm" theme="muted">
        Du {formatDay(report.from)} au {formatDay(report.to)}, comparé {days === 1 ? "à la veille" : `aux ${days} jours précédents`}.
      </Typography>

      <Card>
        <CardHeader>
          <CardTitle>Utilisateurs actifs par jour</CardTitle>
          <CardDescription>
            Aujourd&apos;hui {number.format(now.day)} · 7 derniers jours {number.format(now.week)} · 30 derniers jours{" "}
            {number.format(now.month)} · {number.format(now.installs)} téléphones depuis le début
          </CardDescription>
        </CardHeader>
        <CardContent>
          {current.users > 0 ? (
            <UsageChart daily={report.daily} />
          ) : (
            <div className="h-72 flex items-center justify-center text-center">
              <Typography theme="muted">Aucune ouverture de l&apos;app enregistrée sur cette période.</Typography>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BreakdownCard title="Téléphones" items={report.platforms} total={current.users} label={(n) => PLATFORM_NAMES[n] ?? n} />
        <BreakdownCard title="Versions de l'app" items={report.versions} total={current.users} label={(n) => n || "Inconnue"} />
        <BreakdownCard title="Pays" items={report.countries} total={current.users} label={countryName} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Détail par jour</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="py-2 pr-4 text-left font-medium">Jour</th>
                  <th scope="col" className="py-2 px-4 text-right font-medium">Actifs</th>
                  <th scope="col" className="py-2 px-4 text-right font-medium">Nouveaux</th>
                  <th scope="col" className="py-2 pl-4 text-right font-medium">Ouvertures</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {rows.map((d) => (
                  <tr key={d.date} className="border-b last:border-0">
                    <td className="py-2 pr-4">{formatDay(d.date)}</td>
                    <td className="py-2 px-4 text-right">{number.format(d.users)}</td>
                    <td className="py-2 px-4 text-right">{number.format(d.newUsers)}</td>
                    <td className="py-2 pl-4 text-right">{number.format(d.opens)}</td>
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

function Tile({ label, value, previous }: { label: string; value: number; previous: number }) {
  // Sans période précédente, un pourcentage n'aurait pas de sens
  const change = previous > 0 ? Math.round(((value - previous) / previous) * 100) : null;
  return (
    <Card>
      <CardContent className="p-4 space-y-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-3xl font-semibold">{number.format(value)}</p>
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
                  {number.format(users)} <span className="text-muted-foreground">({Math.round(share)} %)</span>
                </span>
              </div>
              <div className="h-2 rounded bg-muted">
                <div className="h-2 rounded bg-[#257de0] dark:bg-[#338ced]" style={{ width: `${share}%` }} />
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
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
