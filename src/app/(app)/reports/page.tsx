import { requireSession } from "@/lib/auth";
import { getAccounts, getReports } from "@/lib/data";
import { ReportsWorkspace } from "./reports-workspace";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const session = await requireSession();
  const [reports, accounts] = await Promise.all([getReports(session.workspace.id), getAccounts(session.workspace.id)]);

  return (
    <ReportsWorkspace
      role={session.role}
      accounts={accounts.map((account) => ({ platform: account.platform, handle: account.handle }))}
      reports={reports.map((report) => ({
        id: report.id,
        name: report.name,
        periodStart: report.periodStart,
        periodEnd: report.periodEnd,
        platforms: report.platforms,
        metrics: report.metrics,
        createdByName: report.createdByName,
        createdAt: report.createdAt.toISOString(),
        totals: report.snapshot.totals,
        rows: report.snapshot.rows,
        notes: report.snapshot.notes,
      }))}
    />
  );
}
