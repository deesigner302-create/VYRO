"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn, formatCompact, formatNumber } from "@/lib/utils";

const AXIS_STYLE = { fontSize: 11, fill: "#9a9cab" };

type Metric = { key: string; label: string; color: string };

function ChartTooltip({
  active,
  payload,
  label,
  modes,
}: {
  active?: boolean;
  payload?: { dataKey?: string | number; value?: number; color?: string }[];
  label?: string | number;
  modes?: Record<string, "number" | "currency" | "percent">;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[var(--app-border)] bg-[var(--surface)] p-2.5 shadow-[0_12px_30px_-16px_rgba(32,33,43,0.45)]">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={String(entry.dataKey)} className="flex items-center gap-2 text-[12px]">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
            <span className="capitalize text-[var(--text-secondary)]">{String(entry.dataKey)}</span>
            <span className="ml-auto font-semibold text-[var(--text-primary)]">
              {modes?.[String(entry.dataKey)] === "percent"
                ? `${Number(entry.value ?? 0).toFixed(2)}%`
                : formatNumber(entry.value ?? 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PerformanceChart({
  data,
  metrics,
  height = 300,
  initialMetric = "reach",
}: {
  data: Record<string, string | number>[];
  metrics: Metric[];
  height?: number;
  initialMetric?: string;
}) {
  const [active, setActive] = useState<string[]>(metrics.slice(0, 1).map((m) => m.key));
  const [mode, setMode] = useState<"area" | "line">("area");

  const visible = metrics.filter((metric) => active.includes(metric.key));
  const toggle = (key: string) => {
    setActive((prev) => (prev.includes(key) ? (prev.length > 1 ? prev.filter((k) => k !== key) : prev) : [...prev, key]));
  };

  const chartData = useMemo(() => data, [data]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {metrics.map((metric) => (
            <button
              key={metric.key}
              type="button"
              onClick={() => toggle(metric.key)}
              className={cn("chip", active.includes(metric.key) && "chip-active")}
              aria-pressed={active.includes(metric.key)}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: metric.color }} />
              {metric.label}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg border border-[var(--app-border)] p-0.5">
          {(["area", "line"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setMode(option)}
              className={cn(
                "rounded-md px-2 py-1 text-[11.5px] font-medium capitalize transition",
                mode === option ? "bg-[var(--accent-soft)] text-[var(--accent-text)]" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          {mode === "area" ? (
            <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <defs>
                {metrics.map((metric) => (
                  <linearGradient key={metric.key} id={`grad-${metric.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={metric.color} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={metric.color} stopOpacity={0.01} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid stroke="#f1f1f6" vertical={false} />
              <XAxis dataKey="label" tick={AXIS_STYLE} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} tickFormatter={(value) => formatCompact(value)} width={54} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#d9d1ff", strokeWidth: 1 }} />
              {visible.map((metric) => (
                <Area
                  key={metric.key}
                  type="monotone"
                  dataKey={metric.key}
                  stroke={metric.color}
                  strokeWidth={2}
                  fill={`url(#grad-${metric.key})`}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                />
              ))}
            </AreaChart>
          ) : (
            <LineChart data={chartData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#f1f1f6" vertical={false} />
              <XAxis dataKey="label" tick={AXIS_STYLE} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} tickFormatter={(value) => formatCompact(value)} width={54} />
              <Tooltip content={<ChartTooltip />} />
              {visible.map((metric) => (
                <Line
                  key={metric.key}
                  type="monotone"
                  dataKey={metric.key}
                  stroke={metric.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function Sparkline({
  data,
  dataKey,
  color,
  height = 48,
}: {
  data: { label: string; [key: string]: string | number }[];
  dataKey: string;
  color: string;
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`spark-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={1.8} fill={`url(#spark-${dataKey})`} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PlatformComparisonChart({
  data,
  metrics,
  height = 280,
}: {
  data: ({ label: string } & Record<string, string | number>)[];
  metrics: Metric[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={4}>
          <CartesianGrid stroke="#f1f1f6" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} tickFormatter={(v) => formatCompact(v)} width={54} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f7f6fd" }} />
          <Legend
            iconType="circle"
            iconSize={7}
            wrapperStyle={{ fontSize: 11.5, color: "#858797", paddingTop: 8 }}
          />
          {metrics.map((metric) => (
            <Bar key={metric.key} dataKey={metric.key} fill={metric.color} radius={[5, 5, 0, 0]} maxBarSize={26} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SplitDonut({
  data,
  colors = ["#635BDB", "#A99BFF", "#D9D1FF", "#0E9F8F", "#F59E0B"],
  height = 200,
}: {
  data: { label: string; value: number }[];
  colors?: string[];
  height?: number;
}) {
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row">
      <div style={{ height, width: height }} className="shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none">
              {data.map((entry, index) => (
                <Cell key={entry.label} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip modes={{ value: "number" }} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-1.5">
        {data.map((entry, index) => {
          const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
          return (
            <li key={entry.label} className="flex items-center gap-2 text-[12px]">
              <span className="h-2 w-2 rounded-full" style={{ background: colors[index % colors.length] }} />
              <span className="text-[var(--text-secondary)]">{entry.label}</span>
              <span className="ml-auto font-medium text-[var(--text-primary)]">{Math.round((entry.value / total) * 100)}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AudienceBarChart({
  data,
  color = "#635BDB",
  height = 200,
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="#f1f1f6" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} width={44} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f7f6fd" }} />
          <Bar dataKey="value" fill={color} radius={[5, 5, 0, 0]} maxBarSize={30} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
