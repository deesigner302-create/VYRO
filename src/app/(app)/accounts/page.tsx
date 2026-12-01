import Link from "next/link";
import { ArrowUpRight, Info, Plug, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getAccounts, getAnalytics } from "@/lib/data";
import { resolveRange, formatCompact, formatNumber, relativeTime, cn } from "@/lib/utils";
import { PLATFORMS } from "@/lib/constants";
import { Badge, Card, CardHeader, DemoBadge, PageHeader, PlatformIcon } from "@/components/ui";
import { AccountActions } from "./account-actions";

export const dynamic = "force-dynamic";

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const session = await requireSession();
  const range = resolveRange(params.range, params.from, params.to);
  const [accounts, analytics] = await Promise.all([
    getAccounts(session.workspace.id).then((items) => items.filter((item) => !item.isDemo)),
    getAnalytics(session.workspace.id, range),
  ]);

  const canManage = session.role === "owner" || session.role === "admin";
  const totalFollowers = accounts.reduce((sum, account) => sum + account.followers, 0);
  const connected = accounts.filter((account) => account.status !== "disconnected");
  const missing = PLATFORMS.filter((platform) => !accounts.some((account) => account.platform === platform));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={
          <div className="mb-2 flex items-center gap-2">
            <DemoBadge label="Workspace" />
            <span className="text-[11.5px] text-[var(--text-muted)]">Instagram account authorization is available</span>
          </div>
        }
        title="Social accounts"
        description="Connect your accounts and manage profile access from one place."
        actions={
          <Link href="/integrations" className="btn-secondary btn-sm">
            <Plug className="h-3.5 w-3.5" /> Integration settings
          </Link>
        }
      />

      <div className="flex flex-wrap items-start gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-[12px] text-[var(--accent-text)]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Connect Instagram with official authorization. Additional platform APIs and automatic publishing will be available as those integrations are completed.
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[11.5px] font-medium text-[var(--text-muted)]">Accounts visible</p>
          <p className="mt-1 text-[22px] font-semibold">{connected.length}<span className="text-[13px] font-normal text-[var(--text-muted)]"> / {PLATFORMS.length}</span></p>
          <p className="mt-0.5 text-[10.5px] text-[var(--text-faint)]">{accounts.filter((account) => account.status === "disconnected").length} need attention</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11.5px] font-medium text-[var(--text-muted)]">Combined followers</p>
          <p className="mt-1 text-[22px] font-semibold">{formatNumber(totalFollowers)}</p>
          <p className="mt-0.5 text-[10.5px] text-[var(--text-faint)]">Totals from authorized accounts</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11.5px] font-medium text-[var(--text-muted)]">Your access</p>
          <p className="mt-1 text-[22px] font-semibold capitalize">{session.role}</p>
          <p className="mt-0.5 text-[10.5px] text-[var(--text-faint)]">{canManage ? "You can connect and disconnect accounts" : "Read-only — ask an admin for access"}</p>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {accounts.map((account) => {
          const platformData = analytics.platforms.find((item) => item.platform === account.platform);
          return (
            <Card key={account.id} className="card-hover overflow-hidden">
              <div className="flex flex-wrap items-start gap-3 p-4 sm:p-5">
                <PlatformIcon platform={account.platform} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-[14px] font-semibold">{account.displayName}</h2>
                    <span
                      className={cn(
                        "badge",
                        account.status === "demo"
                          ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                          : account.status === "connected"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700",
                      )}
                    >
                      {account.status === "connected" ? "Connected" : "Not connected"}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[var(--text-muted)]">{account.handle}</p>
                  <p className="mt-1 text-[11px] text-[var(--text-faint)]">{account.syncNote}</p>
                </div>
                <AccountActions
                  id={account.id}
                  platform={account.platform}
                  status={account.status}
                  isDemo={account.isDemo}
                  canManage={canManage}
                  lastSynced={account.lastSyncedAt ? account.lastSyncedAt.toISOString() : null}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-[var(--app-border)] bg-[var(--surface-soft)] px-4 py-3 sm:px-5">
                <div>
                  <p className="text-[10.5px] uppercase tracking-wide text-[var(--text-faint)]">Followers</p>
                  <p className="text-[13px] font-semibold">{formatCompact(account.followers)}</p>
                </div>
                <div>
                  <p className="text-[10.5px] uppercase tracking-wide text-[var(--text-faint)]">Engagement</p>
                  <p className="text-[13px] font-semibold">{Number(account.engagementRate).toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-[10.5px] uppercase tracking-wide text-[var(--text-faint)]">Reach ({range.days}d)</p>
                  <p className="text-[13px] font-semibold">{formatCompact(platformData?.reach ?? 0)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5 sm:px-5">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--text-faint)]" />
                <span className="text-[10.5px] text-[var(--text-faint)]">Permissions:</span>
                {account.permissions.slice(0, 3).map((permission) => (
                  <Badge key={permission}>{permission}</Badge>
                ))}
                <Link href={`/analytics?platform=${account.platform}`} className="ml-auto text-[11px] font-medium text-[var(--accent-text)] hover:underline">
                  Analytics <ArrowUpRight className="inline h-3 w-3" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      {missing.length > 0 && (
        <Card>
          <CardHeader title="Available to connect" subtitle="Connect a platform to start managing your accounts." />
          <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
            {missing.map((platform) => (
              <div key={platform} className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--app-border)] p-3">
                <PlatformIcon platform={platform} muted />
                <div className="flex-1">
                  <p className="text-[12.5px] font-medium capitalize">{platform}</p>
                  <p className="text-[10.5px] text-[var(--text-faint)]">Not in this workspace</p>
                </div>
                <AccountActions id="" platform={platform} status="disconnected" canManage={canManage} lastSynced={null} compact />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-muted)]">
          <Users className="h-3.5 w-3.5" />
          <span>
            Audience details require the relevant permissions and an authorized platform account.
          </span>
          <Link href="/audience" className="ml-auto chip">
            Audience overview
          </Link>
          <Link href="/integrations" className="chip">
            <RefreshCw className="h-3 w-3" /> Sync settings
          </Link>
        </div>
      </Card>
    </div>
  );
}
