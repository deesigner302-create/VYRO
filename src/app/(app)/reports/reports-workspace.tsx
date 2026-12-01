"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, FileText, Loader2, Plus, Printer, Trash2, ArrowUpRight } from "lucide-react";
import type { Platform } from "@/db/schema";
import { PLATFORM_META } from "@/lib/constants";
import { deleteReport, generateReport } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Badge, Card, CardHeader, DemoBadge, EmptyState, PlatformIcon } from "@/components/ui";
import { cn, formatCompact, formatDate, formatNumber } from "@/lib/utils";

type Report = {
  id: string;
  name: string;
  periodStart: string;
  periodEnd: string;
  platforms: Platform[];
  metrics: string[];
  createdByName: string;
  createdAt: string;
  totals: Record<string, number>;
  rows: { label: string; reach: number; engagement: number; followers: number; clicks: number }[];
  notes: string;
};

const METRIC_OPTIONS = [
  { key: "reach", label: "Reach" },
  { key: "engagement", label: "Engagement" },
  { key: "followers", label: "New followers" },
  { key: "clicks", label: "Link clicks" },
  { key: "impressions", label: "Impressions" },
];

export function ReportsWorkspace({
  role,
  accounts,
  reports,
}: {
  role: string;
  accounts: { platform: Platform; handle: string }[];
  reports: Report[];
}) {
  const router = useRouter();
  const { push } = useToast();
  const [pending, startTransition] = useTransition();
  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const [form, setForm] = useState({
    name: "Monthly social performance",
    from: monthAgo,
    to: today,
    platforms: accounts.map((account) => account.platform) as Platform[],
    metrics: ["reach", "engagement", "followers", "clicks"],
  });

  const create = () => {
    startTransition(async () => {
      const result = await generateReport(form);
      push({
        title: result.ok ? "Report generated" : "Could not generate report",
        description: result.message ?? result.error,
        variant: result.ok ? "success" : "error",
      });
      if (result.ok) router.refresh();
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      const result = await deleteReport(id);
      push({ title: result.ok ? "Report deleted" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <DemoBadge label="Stored analytics" />
            <span className="text-[11.5px] text-[var(--text-muted)]">Generated from database records, not screenshots</span>
          </div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">Reports</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Choose a period, accounts and metrics, then generate a shareable report. Export as CSV or save the print view
            as PDF.
          </p>
        </div>
        <Badge tone="violet">Role: <span className="capitalize">{role}</span></Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]">
              <Plus className="h-3.5 w-3.5" />
            </span>
            <div>
              <h2 className="text-[13.5px] font-semibold">Generate a report</h2>
              <p className="text-[10.5px] text-[var(--text-muted)]">Snapshots are stored with the workspace.</p>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <label className="label" htmlFor="report-name">Report name</label>
              <input id="report-name" className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label" htmlFor="report-from">Period start</label>
                <input id="report-from" type="date" className="input" value={form.from} max={form.to} onChange={(event) => setForm({ ...form, from: event.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="report-to">Period end</label>
                <input id="report-to" type="date" className="input" value={form.to} min={form.from} max={today} onChange={(event) => setForm({ ...form, to: event.target.value })} />
              </div>
            </div>
            <div>
              <span className="label">Social accounts</span>
              <div className="flex flex-wrap gap-1.5">
                {accounts.map((account) => (
                  <button
                    key={account.platform}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        platforms: prev.platforms.includes(account.platform)
                          ? prev.platforms.filter((platform) => platform !== account.platform)
                          : [...prev.platforms, account.platform],
                      }))
                    }
                    className={cn("chip", form.platforms.includes(account.platform) && "chip-active")}
                  >
                    <PlatformIcon platform={account.platform} size="xs" muted={!form.platforms.includes(account.platform)} />
                    {PLATFORM_META[account.platform].name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">Metrics</span>
              <div className="flex flex-wrap gap-1.5">
                {METRIC_OPTIONS.map((metric) => (
                  <button
                    key={metric.key}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        metrics: prev.metrics.includes(metric.key)
                          ? prev.metrics.filter((key) => key !== metric.key)
                          : [...prev.metrics, metric.key],
                      }))
                    }
                    className={cn("chip", form.metrics.includes(metric.key) && "chip-active")}
                  >
                    {metric.label}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" className="btn-primary w-full" disabled={pending} onClick={create}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />} Generate report
            </button>
            <p className="text-[10.5px] leading-relaxed text-[var(--text-faint)]">
              Reports include a metric summary, platform breakdown and data-source information. Empty selections are
              rejected by the server.
            </p>
          </div>
        </Card>

        <div className="space-y-3">
          {reports.length === 0 ? (
            <Card>
              <EmptyState icon={FileText} title="No reports yet" description="Generate your first report to see stored snapshots here." />
            </Card>
          ) : (
            reports.map((report) => (
              <Card key={report.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[13.5px] font-semibold">{report.name}</h2>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {formatDate(report.periodStart, { month: "short", day: "numeric" })} – {formatDate(report.periodEnd, { month: "short", day: "numeric", year: "numeric" })} ·{" "}
                      {report.createdByName} · generated {formatDate(report.createdAt, { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {report.platforms.map((platform) => <PlatformIcon key={platform} platform={platform} size="xs" />)}
                    <DemoBadge label="Workspace data" />
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: "Reach", value: formatCompact(report.totals.reach ?? 0) },
                    { label: "Engagement", value: formatCompact(report.totals.engagement ?? 0) },
                    { label: "Clicks", value: formatCompact(report.totals.clicks ?? 0) },
                    { label: "Impressions", value: formatCompact(report.totals.impressions ?? 0) },
                  ].map((metric) => (
                    <div key={metric.label} className="rounded-lg border border-[var(--app-border)] p-2">
                      <p className="text-[9.5px] uppercase tracking-wide text-[var(--text-faint)]">{metric.label}</p>
                      <p className="text-[13px] font-semibold">{metric.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-2.5 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left">
                    <thead className="table-head">
                      <tr>
                        <th className="px-2 py-1.5">Platform</th>
                        <th className="px-2 py-1.5">Reach</th>
                        <th className="px-2 py-1.5">Engagement</th>
                        <th className="px-2 py-1.5">New followers</th>
                        <th className="px-2 py-1.5">Clicks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f4f4f8] text-[11px]">
                      {report.rows.map((row) => (
                        <tr key={row.label}>
                          <td className="px-2 py-1.5 font-medium">{row.label}</td>
                          <td className="px-2 py-1.5">{formatNumber(row.reach)}</td>
                          <td className="px-2 py-1.5">{formatNumber(row.engagement)}</td>
                          <td className="px-2 py-1.5">{formatNumber(row.followers)}</td>
                          <td className="px-2 py-1.5">{formatNumber(row.clicks)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--app-border)] pt-2.5">
                  <Link href={`/reports/${report.id}`} className="btn-secondary btn-sm">
                    <Printer className="h-3.5 w-3.5" /> Open report
                  </Link>
                  <a href={`/api/reports/${report.id}/export?format=csv`} className="btn-secondary btn-sm">
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </a>
                  <Link href={`/reports/${report.id}?print=1`} className="btn-ghost btn-sm">
                    PDF / print view <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <button type="button" className="btn-ghost btn-sm ml-auto text-rose-600" disabled={pending} onClick={() => remove(report.id)}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-[var(--text-faint)]">{report.notes}</p>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
