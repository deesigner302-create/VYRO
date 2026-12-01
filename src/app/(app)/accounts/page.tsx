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
    getAccounts(session.workspace.id),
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
            <DemoBadge label="Demo workspace" />
            <span className="text-[11.5px] text-[#858797]">No live platform tokens are stored</span>
          </div>
        }
        title="Social accounts"
        description="Five sample accounts are pre-connected in demo mode so you can explore the full workflow. Connecting real accounts requires OAuth credentials configured for this deployment."
        actions={
          <Link href="/integrations" className="btn-secondary btn-sm">
            <Plug className="h-3.5 w-3.5" /> Integration settings
          </Link>
        }
      />

      <div className="flex flex-wrap items-start gap-2 rounded-xl border border-[#e0daff] bg-[#f7f5ff] px-3.5 py-2.5 text-[12px] text-[#544bbd]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          These account cards are demo connections. Metrics are generated sample data and are labelled accordingly
          everywhere in VYRO. Connect/disconnect actions update workspace state only — no OAuth handshake is simulated.
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[11.5px] font-medium text-[#858797]">Accounts in demo mode</p>
          <p className="mt-1 text-[22px] font-semibold">{connected.length}<span className="text-[13px] font-normal text-[#858797]"> / {PLATFORMS.length}</span></p>
          <p className="mt-0.5 text-[10.5px] text-[#a2a4b3]">{accounts.filter((account) => account.status === "disconnected").length} need attention</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11.5px] font-medium text-[#858797]">Combined followers</p>
          <p className="mt-1 text-[22px] font-semibold">{formatNumber(totalFollowers)}</p>
          <p className="mt-0.5 text-[10.5px] text-[#a2a4b3]">Sample follower totals</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11.5px] font-medium text-[#858797]">Your access</p>
          <p className="mt-1 text-[22px] font-semibold capitalize">{session.role}</p>
          <p className="mt-0.5 text-[10.5px] text-[#a2a4b3]">{canManage ? "You can connect and disconnect accounts" : "Read-only — ask an admin for access"}</p>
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
                          ? "border-[#e0daff] bg-[#f4f2ff] text-[#6a5fe0]"
                          : account.status === "connected"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700",
                      )}
                    >
                      {account.status === "demo" ? "Demo connection" : account.status === "connected" ? "Connected" : "Disconnected"}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#858797]">{account.handle}</p>
                  <p className="mt-1 text-[11px] text-[#a2a4b3]">{account.syncNote}</p>
                </div>
                <AccountActions
                  id={account.id}
                  platform={account.platform}
                  status={account.status}
                  canManage={canManage}
                  lastSynced={account.lastSyncedAt ? account.lastSyncedAt.toISOString() : null}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-[#f4f4f8] bg-[#fbfbfd] px-4 py-3 sm:px-5">
                <div>
                  <p className="text-[10.5px] uppercase tracking-wide text-[#a2a4b3]">Followers</p>
                  <p className="text-[13px] font-semibold">{formatCompact(account.followers)}</p>
                </div>
                <div>
                  <p className="text-[10.5px] uppercase tracking-wide text-[#a2a4b3]">Engagement</p>
                  <p className="text-[13px] font-semibold">{Number(account.engagementRate).toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-[10.5px] uppercase tracking-wide text-[#a2a4b3]">Reach ({range.days}d)</p>
                  <p className="text-[13px] font-semibold">{formatCompact(platformData?.reach ?? 0)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5 sm:px-5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#a2a4b3]" />
                <span className="text-[10.5px] text-[#a2a4b3]">Permissions:</span>
                {account.permissions.slice(0, 3).map((permission) => (
                  <Badge key={permission}>{permission}</Badge>
                ))}
                <Link href={`/analytics?platform=${account.platform}`} className="ml-auto text-[11px] font-medium text-[#635bdb] hover:underline">
                  Analytics <ArrowUpRight className="inline h-3 w-3" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      {missing.length > 0 && (
        <Card>
          <CardHeader title="Available to connect" subtitle="Demo connections can be created instantly for exploration." />
          <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
            {missing.map((platform) => (
              <div key={platform} className="flex items-center gap-3 rounded-xl border border-dashed border-[#dcdce7] p-3">
                <PlatformIcon platform={platform} muted />
                <div className="flex-1">
                  <p className="text-[12.5px] font-medium capitalize">{platform}</p>
                  <p className="text-[10.5px] text-[#a2a4b3]">Not in this workspace</p>
                </div>
                <AccountActions id="" platform={platform} status="disconnected" canManage={canManage} lastSynced={null} compact />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#858797]">
          <Users className="h-3.5 w-3.5" />
          <span>
            Account-level audience records are not displayed because demo connections don&apos;t expose profile-level
            permissions. VYRO never fabricates personal follower data.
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
