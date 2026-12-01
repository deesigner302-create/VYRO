import { getSession } from "@/lib/auth";
import { getReport } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession({ allowDemoFallback: process.env.VYRO_GUEST_DEMO === "1" });
  if (!session) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  const report = await getReport(session.workspace.id, id);
  if (!report) return new Response("Report not found", { status: 404 });

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "csv";
  const safeName = report.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  if (format === "json") {
    return Response.json(report.snapshot, {
      headers: { "Content-Disposition": `attachment; filename="${safeName}.json"` },
    });
  }

  const lines: string[] = [];
  lines.push(`VYRO report,${report.name}`);
  lines.push(`Workspace,${session.workspace.name}`);
  lines.push(`Period,${report.periodStart},${report.periodEnd}`);
  lines.push(`Prepared by,${report.createdByName}`);
  lines.push(`Platforms,${report.platforms.join(" ")}`);
  lines.push(`Metrics,${report.metrics.join(" ")}`);
  lines.push("");
  lines.push("Platform,Reach,Engagement,New followers,Clicks");
  for (const row of report.snapshot.rows) {
    lines.push([row.label, row.reach, row.engagement, row.followers, row.clicks].join(","));
  }
  lines.push("");
  lines.push("Total reach,Total engagement,Total clicks,Total impressions");
  const totals = report.snapshot.totals;
  lines.push([totals.reach ?? 0, totals.engagement ?? 0, totals.clicks ?? 0, totals.impressions ?? 0].join(","));
  lines.push("");
  lines.push(`Note,"${report.snapshot.notes.replace(/"/g, '""')}"`);

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeName}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
