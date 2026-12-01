import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText, Printer } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getReport } from "@/lib/data";
import { PLATFORM_META } from "@/lib/constants";
import { formatDate, formatNumber } from "@/lib/utils";
import { PlatformIcon } from "@/components/ui";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

export default async function ReportDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const session = await requireSession();
  const report = await getReport(session.workspace.id, id);
  if (!report) notFound();
  const snapshot = report.snapshot;
  const rows = snapshot.rows ?? [];
  const totals = snapshot.totals ?? {};
  const engagementRate = totals.reach ? ((totals.engagement ?? 0) / totals.reach) * 100 : 0;
  const maxReach = Math.max(...rows.map((row) => row.reach), 1);

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link href="/reports" className="btn-ghost btn-sm">
          <ArrowLeft className="h-3.5 w-3.5" /> All reports
        </Link>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <a href={`/api/reports/${report.id}/export?format=csv`} className="btn-secondary btn-sm">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
          <PrintButton />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f0f0f5] p-5">
          <div className="flex items-start gap-3">
            <span className="vyro-mark flex h-10 w-10 items-center justify-center rounded-xl text-[17px] font-bold text-white">V</span>
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#a2a4b3]">VYRO performance report</p>
              <h1 className="text-[20px] font-semibold tracking-[-0.02em]">{report.name}</h1>
              <p className="mt-0.5 text-[11.5px] text-[#858797]">
                {formatDate(report.periodStart)} – {formatDate(report.periodEnd)} · {session.workspace.name}
              </p>
            </div>
          </div>
          <div className="text-right text-[10.5px] text-[#858797]">
            <p>Prepared by {report.createdByName}</p>
            <p>Generated {formatDate(report.createdAt)}</p>
            <p className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#e0daff] bg-[#f4f2ff] px-1.5 py-0.5 font-semibold text-[#6a5fe0]">
              <FileText className="h-2.5 w-2.5" /> Demo sample data
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-[#f0f0f5] sm:grid-cols-4 sm:divide-y-0">
          {[
            { label: "Reach", value: formatNumber(totals.reach ?? 0) },
            { label: "Engagement", value: formatNumber(totals.engagement ?? 0) },
            { label: "Engagement rate", value: `${engagementRate.toFixed(2)}%` },
            { label: "New followers", value: formatNumber(totals.followers ?? 0) },
          ].map((metric) => (
            <div key={metric.label} className="p-4">
              <p className="text-[10px] uppercase tracking-wide text-[#a2a4b3]">{metric.label}</p>
              <p className="mt-1 text-[18px] font-semibold tracking-[-0.02em]">{metric.value}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-[#f0f0f5] p-5">
          <h2 className="text-[13px] font-semibold">Platform breakdown</h2>
          <table className="mt-2 w-full text-left">
            <thead className="table-head">
              <tr>
                <th className="px-2 py-2">Platform</th>
                <th className="px-2 py-2">Reach</th>
                <th className="px-2 py-2">Engagement</th>
                <th className="px-2 py-2">New followers</th>
                <th className="px-2 py-2">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f4f4f8] text-[12px]">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="px-2 py-2 font-medium">
                    <span className="flex items-center gap-1.5">
                      {PLATFORM_META[row.label.toLowerCase() as keyof typeof PLATFORM_META] ? (
                        <PlatformIcon platform={row.label.toLowerCase() as keyof typeof PLATFORM_META} size="xs" />
                      ) : null}
                      {row.label}
                    </span>
                  </td>
                  <td className="px-2 py-2">{formatNumber(row.reach)}</td>
                  <td className="px-2 py-2">{formatNumber(row.engagement)}</td>
                  <td className="px-2 py-2">{formatNumber(row.followers)}</td>
                  <td className="px-2 py-2">{formatNumber(row.clicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#f0f0f5] p-5">
          <h2 className="text-[13px] font-semibold">Reach share</h2>
          <div className="mt-2 space-y-2">
            {rows.map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#5f6172]">{row.label}</span>
                  <span className="font-medium">{formatNumber(row.reach)}</span>
                </div>
                <div className="mt-0.5 h-2 w-full overflow-hidden rounded-full bg-[#f0f0f6]">
                  <div className="h-full rounded-full bg-[#635bdb]" style={{ width: `${(row.reach / maxReach) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-[#f0f0f5] bg-[#fbfbfd] p-5 text-[10.5px] leading-relaxed text-[#858797]">
          {snapshot.notes} Metrics selected: {report.metrics.join(", ")}. Accounts: {report.platforms.join(", ") || "all"}.{" "}
          {query.print ? "Use your browser print dialog to save this view as a PDF." : ""}
        </div>
      </div>
    </div>
  );
}
