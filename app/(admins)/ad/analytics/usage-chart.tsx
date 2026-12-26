"use client";

// Chargé à la demande : la bibliothèque de graphiques est lourde.
import { useReducedMotion } from "framer-motion";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { UsageReport } from "@/lib/analytics/periods";

type Day = UsageReport["daily"][number];

const number = new Intl.NumberFormat("fr-FR");
const shortDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeZone: "UTC" });
const parse = (day: string) => new Date(`${day}T00:00:00Z`);

function DayTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: Day }[] }) {
  const day = payload?.[0]?.payload;
  if (!active || !day) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      <p className="text-xs text-muted-foreground">{longDate.format(parse(day.date))}</p>
      <p><strong>{number.format(day.users)}</strong> utilisateurs actifs</p>
      <p className="text-muted-foreground">
        {number.format(day.newUsers)} nouveaux · {number.format(day.opens)} ouvertures
      </p>
    </div>
  );
}

export function UsageChart({ daily }: { daily: Day[] }) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="h-72 w-full text-[#257de0] dark:text-[#338ced]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={daily} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="date"
            tickFormatter={(day: string) => shortDate.format(parse(day))}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            minTickGap={32}
          />
          <YAxis
            allowDecimals={false}
            tickFormatter={(value: number) => number.format(value)}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip content={<DayTooltip />} cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }} />
          <Area
            type="linear"
            dataKey="users"
            stroke="currentColor"
            strokeWidth={2}
            fill="currentColor"
            fillOpacity={0.1}
            // Une période d'un seul jour n'a pas de ligne : on montre le point
            dot={daily.length === 1 ? { r: 4, fill: "currentColor" } : false}
            activeDot={{ r: 4, fill: "currentColor", stroke: "var(--card)", strokeWidth: 2 }}
            isAnimationActive={!reduceMotion}
            animationDuration={700}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
