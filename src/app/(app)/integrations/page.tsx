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
  instagram: { api: "Instagram API with Instagram Login", required: ["INSTAGRAM_CLIENT_ID", "INSTAGRAM_CLIENT_SECRET", "INSTAGRAM_REDIRECT_URI", "VYRO_TOKEN_ENCRYPTION_KEY"] },
  facebook: { api: "Facebook Graph API", required: ["FACEBOOK_CLIENT_ID", "FACEBOOK_CLIENT_SECRET"] },
  tiktok: { api: "TikTok Content Posting API", required: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"] },
  youtube: { api: "YouTube Data API v3", required: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"] },
  linkedin: { api: "LinkedIn Marketing API", required: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"] },
};

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ instagram?: string }> }) {
  const params = await searchParams;
  const session = await requireSession();
  const accounts = await getAccounts(session.workspace.id);
  const canManage = session.role === "owner" || session.role === "admin";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={
          <div className="mb-2 flex items-center gap-2">
            <DemoBadge label="Instagram connection" />
            <span className="text-[11.5px] text-[var(--text-muted)]">Additional platform connections are in development</span>
          </div>
        }
        title="Integrations"
        description="Securely connect supported accounts and manage the permissions granted to VYRO."
      />

      {params.instagram && (
        <div role="status" className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-[12px] text-[var(--accent-text)]">
          {params.instagram === "connected"
            ? "Instagram connected successfully! Profile and followers were retrieved from the real API."
            : params.instagram === "config"
              ? "Instagram is not configured yet. Set client ID, secret, redirect URI and the 64-character hex encryption key in Render."
              : params.instagram === "cancelled"
                ? "Instagram authorization was cancelled. No account was connected."
                : params.instagram === "forbidden"
                  ? "Sign in as workspace owner or admin to connect Instagram."
                  : params.instagram === "state"
                    ? "Instagram connection expired or was interrupted. Try Connect Instagram again."
                    : "Instagram authorization failed. Verify the Meta app configuration and your access permissions."
          }
        </div>
      )}
      <div className="flex flex-wrap items-start gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-[12px] text-[var(--accent-text)]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Instagram supports official authorization and encrypted tokens. Other platforms require additional API setup. Automatic publishing is not enabled yet.
        </span>
        <Link href="/help" className="ml-auto shrink-0 font-semibold underline-offset-2 hover:underline">Integration guide</Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {PLATFORMS.map((platform) => {
          const account = accounts.find((item) => item.platform === platform && !item.isDemo);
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
                          : status === "connected" && !account?.isDemo
                            ? "badge border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "badge border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                      }
                    >
                      {status === "connected" && !account?.isDemo ? "Connected" : "Not connected"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">{notes.api}</p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    {account ? `${account.displayName} · ${account.handle}` : "Not part of this workspace"}
                  </p>
                </div>
                <AccountActions
                  id={account?.id ?? ""}
                  platform={platform}
                  status={status}
                  isDemo={account?.isDemo ?? true}
                  canManage={canManage}
                  lastSynced={account?.lastSyncedAt ? account.lastSyncedAt.toISOString() : null}
                />
              </div>

              <div className="mt-3 grid gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--surface-soft)] p-2.5 sm:grid-cols-2">
                <div>
                  <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">
                    <ShieldCheck className="h-3 w-3" /> {account?.platform === "instagram" && !account.isDemo ? "Granted permissions" : "Planned permissions"}
                  </p>
                  <ul className="space-y-0.5">
                    {(platform === "instagram" && account && !account.isDemo ? account.permissions : DEFAULT_PERMISSIONS).map((permission) => (
                      <li key={permission} className="flex items-center gap-1 text-[10.5px] text-[var(--text-secondary)]">
                        <Check className="h-2.5 w-2.5 text-emerald-500" /> {permission}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">
                    <KeyRound className="h-3 w-3" /> Required env vars
                  </p>
                  <ul className="space-y-0.5">
                    {notes.required.map((env) => (
                      <li key={env} className="flex items-center gap-1 font-mono text-[10.5px] text-[var(--text-secondary)]">
                        <Lock className="h-2.5 w-2.5 text-[#a99bff]" /> {env}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 flex items-center gap-1 text-[10px] text-[var(--text-faint)]">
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
          subtitle="How VYRO is designed to move from local mode to live publishing."
          action={<Badge tone="violet"><Link2 className="h-3 w-3" /> Server-side only</Badge>}
        />
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          {[
            { step: "1", title: "OAuth connect", body: "Server route requests platform scopes and stores tokens encrypted per workspace, never in the browser." },
            { step: "2", title: "Sync insights", body: "Scheduled jobs pull reach, engagement and follower metrics from official APIs into the analytics tables." },
            { step: "3", title: "Publish", body: "Approved content is delivered via platform publishing endpoints; responses and failures are logged per post." },
            { step: "4", title: "Inbox relay", body: "Webhook subscriptions feed comments and messages into the inbox, with replies posted through supported APIs." },
          ].map((item) => (
            <div key={item.step} className="rounded-xl border border-[var(--app-border)] p-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[10.5px] font-semibold text-[var(--accent-text)]">{item.step}</span>
              <p className="mt-2 text-[12px] font-semibold">{item.title}</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-[var(--text-muted)]">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-[var(--app-border)] px-4 py-2.5 text-[10.5px] text-[var(--text-faint)] sm:px-5">
          Instagram user access tokens are encrypted in PostgreSQL on the server. App secrets live only in Render environment variables.
        </div>
      </Card>
    </div>
  );
}
