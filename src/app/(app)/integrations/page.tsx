import Link from "next/link";
import { Check, Clock, Info, KeyRound, Link2, Lock, ShieldCheck } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getAccounts } from "@/lib/data";
import { DEFAULT_PERMISSIONS, PLATFORMS, PLATFORM_META } from "@/lib/constants";
import { relativeTime } from "@/lib/utils";
import { Badge, Card, CardHeader, DemoBadge, PageHeader, PlatformIcon } from "@/components/ui";
import { AccountActions } from "../accounts/account-actions";

export const dynamic = "force-dynamic";

const API_NOTES: Record<string, { api: string; required: string[] }> = {
  instagram: { api: "Instagram Graph API", required: ["INSTAGRAM_CLIENT_ID", "INSTAGRAM_CLIENT_SECRET"] },
  facebook: { api: "Facebook Graph API", required: ["FACEBOOK_CLIENT_ID", "FACEBOOK_CLIENT_SECRET"] },
  tiktok: { api: "TikTok Content Posting API", required: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"] },
  youtube: { api: "YouTube Data API v3", required: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"] },
  linkedin: { api: "LinkedIn Marketing API", required: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"] },
};

export default async function IntegrationsPage() {
  const session = await requireSession();
  const accounts = await getAccounts(session.workspace.id);
  const canManage = session.role === "owner" || session.role === "admin";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={
          <div className="mb-2 flex items-center gap-2">
            <DemoBadge label="Demo integrations" />
            <span className="text-[11.5px] text-[#858797]">No OAuth credentials configured in this environment</span>
          </div>
        }
        title="Integrations"
        description="Connect social platforms through official OAuth APIs. When credentials are unavailable, VYRO labels the workspace as demo mode rather than simulating a live connection."
      />

      <div className="flex flex-wrap items-start gap-2 rounded-xl border border-[#e0daff] bg-[#f7f5ff] px-3.5 py-2.5 text-[12px] text-[#544bbd]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Demo connections update workspace state only. No account tokens are requested, stored or exchanged. Add the
          environment variables below and wire the OAuth callback routes to enable live publishing and insights.
        </span>
        <Link href="/help" className="ml-auto shrink-0 font-semibold underline-offset-2 hover:underline">Integration guide</Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {PLATFORMS.map((platform) => {
          const account = accounts.find((item) => item.platform === platform);
          const notes = API_NOTES[platform];
          const status = account?.status ?? "disconnected";
          return (
            <Card key={platform} className="p-4">
              <div className="flex flex-wrap items-start gap-3">
                <PlatformIcon platform={platform} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-[13.5px] font-semibold">{PLATFORM_META[platform].name}</h2>
                    <span
                      className={
                        status === "disconnected"
                          ? "badge border-rose-200 bg-rose-50 text-rose-700"
                          : "badge border-[#e0daff] bg-[#f4f2ff] text-[#6a5fe0]"
                      }
                    >
                      {status === "disconnected" ? "Needs attention" : status === "connected" ? "Connected" : "Demo connection"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#858797]">{notes.api}</p>
                  <p className="mt-1 text-[11px] text-[#5f6172]">
                    {account ? `${account.displayName} · ${account.handle}` : "Not part of this workspace"}
                  </p>
                </div>
                <AccountActions
                  id={account?.id ?? ""}
                  platform={platform}
                  status={status}
                  canManage={canManage}
                  lastSynced={account?.lastSyncedAt ? account.lastSyncedAt.toISOString() : null}
                />
              </div>

              <div className="mt-3 grid gap-3 rounded-xl border border-[#e9e9f0] bg-[#fbfbfd] p-2.5 sm:grid-cols-2">
                <div>
                  <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#a2a4b3]">
                    <ShieldCheck className="h-3 w-3" /> Permissions
                  </p>
                  <ul className="space-y-0.5">
                    {DEFAULT_PERMISSIONS.map((permission) => (
                      <li key={permission} className="flex items-center gap-1 text-[10.5px] text-[#5f6172]">
                        <Check className="h-2.5 w-2.5 text-emerald-500" /> {permission}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#a2a4b3]">
                    <KeyRound className="h-3 w-3" /> Required env vars
                  </p>
                  <ul className="space-y-0.5">
                    {notes.required.map((env) => (
                      <li key={env} className="flex items-center gap-1 font-mono text-[10.5px] text-[#5f6172]">
                        <Lock className="h-2.5 w-2.5 text-[#a99bff]" /> {env}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 flex items-center gap-1 text-[10px] text-[#a2a4b3]">
                    <Clock className="h-2.5 w-2.5" /> Last sync {account?.lastSyncedAt ? relativeTime(account.lastSyncedAt) : "never"}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="API integration architecture"
          subtitle="How VYRO is designed to move from demo mode to live publishing."
          action={<Badge tone="violet"><Link2 className="h-3 w-3" /> Server-side only</Badge>}
        />
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          {[
            { step: "1", title: "OAuth connect", body: "Server route requests platform scopes and stores tokens encrypted per workspace, never in the browser." },
            { step: "2", title: "Sync insights", body: "Scheduled jobs pull reach, engagement and follower metrics from official APIs into the analytics tables." },
            { step: "3", title: "Publish", body: "Approved content is delivered via platform publishing endpoints; responses and failures are logged per post." },
            { step: "4", title: "Inbox relay", body: "Webhook subscriptions feed comments and messages into the inbox, with replies posted through supported APIs." },
          ].map((item) => (
            <div key={item.step} className="rounded-xl border border-[#e9e9f0] p-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#f1efff] text-[10.5px] font-semibold text-[#544bbd]">{item.step}</span>
              <p className="mt-2 text-[12px] font-semibold">{item.title}</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#858797]">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-[#f4f4f8] px-4 py-2.5 text-[10.5px] text-[#a2a4b3] sm:px-5">
          Tokens are read from server environment variables only. Client components never receive secrets.
        </div>
      </Card>
    </div>
  );
}
