import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Eye,
  Info,
  MousePointerClick,
  Plus,
  Send,
  Sparkles,
  TriangleAlert,
  Users,
  Activity as ActivityIcon,
  MessageSquare,
  Link2,
  Megaphone,
  RefreshCw,
  Clock,
  FileText,
} from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getAccounts, getActivity, getAnalytics, getCampaigns, getPosts } from "@/lib/data";
import { resolveRange, formatCompact, formatNumber, changePercent, cn, relativeTime, formatDateTime, toISODate } from "@/lib/utils";
import { postMediaSrc } from "@/lib/media";
import { Avatar, Badge, Card, CardHeader, DemoBadge, EmptyState, PageHeader, PlatformIcon, StatusBadge } from "@/components/ui";
import { PerformanceChart, Sparkline } from "@/components/charts";

export const dynamic = "force-dynamic";

const ACTIVITY_ICONS = {
  publish: CheckCircle2,
  campaign: Megaphone,
  schedule: CalendarDays,
  comment: MessageSquare,
  account: Link2,
  team: Users,
} as const;

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const session = await requireSession();
  const range = resolveRange(params.range, params.from, params.to);
  const [accounts, analytics, allPosts, activity, campaigns] = await Promise.all([
    getAccounts(session.workspace.id),
    getAnalytics(session.workspace.id, range),
    getPosts(session.workspace.id),
    getActivity(session.workspace.id, 6),
    getCampaigns(session.workspace.id),
  ]);

  const { totals, prevTotals, series } = analytics;
  const now = new Date();
  const upcoming = allPosts
    .filter((post) => ["scheduled", "approved", "in_review"].includes(post.status) && post.scheduledAt && post.scheduledAt >= new Date(now.toDateString()))
    .sort((a, b) => (a.scheduledAt?.getTime() ?? 0) - (b.scheduledAt?.getTime() ?? 0))
    .slice(0, 4);
  const awaitingReview = allPosts.filter((post) => post.status === "in_review");
  const activeCampaigns = campaigns.filter((campaign) => campaign.status === "active");
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = session.user.name.split(" ")[0];

  const publishedByDay = new Map<string, number>();
  for (const row of analytics.rows) {
    publishedByDay.set(row.day, (publishedByDay.get(row.day) ?? 0) + row.postsPublished);
  }
  const publishedSeries = series.map((point) => ({ label: point.label, value: publishedByDay.get(point.date) ?? 0 }));

  const reachSeries = series.map((point) => ({ label: point.label, value: point.reach }));
  const engagementSeries = series.map((point) => ({ label: point.label, value: point.engagement }));
  const followerSeries = series.map((point) => ({ label: point.label, value: point.followers }));
  const publishedDelta = totals.postsPublished - prevTotals.postsPublished;

  const kpis = [
    {
      label: "Total reach",
      value: formatCompact(totals.reach),
      exact: formatNumber(totals.reach),
      icon: Eye,
      delta: changePercent(totals.reach, prevTotals.reach),
      deltaLabel: "vs previous period",
      series: reachSeries,
      color: "#635BDB",
    },
    {
      label: "Engagement rate",
      value: `${totals.engagementRate.toFixed(2)}%`,
      exact: `${formatNumber(totals.engagement)} interactions`,
      icon: MousePointerClick,
      delta: totals.engagementRate - prevTotals.engagementRate,
      deltaLabel: "pts vs previous",
      series: engagementSeries,
      color: "#0E9F8F",
    },
    {
      label: "Total followers",
      value: formatNumber(totals.followers || accounts.reduce((sum, account) => sum + account.followers, 0)),
      exact: `+${formatNumber(totals.newFollowers)} new in range`,
      icon: Users,
      delta: changePercent(totals.followers, prevTotals.followers),
      deltaLabel: "vs previous period",
      series: followerSeries,
      color: "#8A7CF5",
    },
    {
      label: "Published posts",
      value: formatNumber(totals.postsPublished),
      exact: `${publishedDelta >= 0 ? "+" : ""}${formatNumber(publishedDelta)} in ${range.days === 7 ? "7 days" : `${range.days} days`}`,
      icon: Send,
      delta: changePercent(totals.postsPublished, prevTotals.postsPublished),
      deltaLabel: "vs previous period",
      series: publishedSeries,
      color: "#F59E0B",
    },
  ];

  // Do not display seeded example metrics as real social analytics.
  if (!accounts.some((account) => !account.isDemo && account.status === "connected")) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[var(--accent-text)]">{session.workspace.name}</p>
            <h1 className="mt-1 text-[27px] font-bold tracking-tight text-[var(--text-primary)] sm:text-[32px]">{greeting}, {firstName}.</h1>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">Your workspace is ready for the next big idea.</p>
          </div>
          <Link href="/studio" className="btn-primary"><Plus className="h-4 w-4" /> Create content</Link>
        </div>
        <div className="relative overflow-hidden rounded-[28px] border border-[var(--accent-border)] bg-[var(--surface)] px-6 py-11 sm:px-10 sm:py-14">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute right-12 bottom-0 h-48 w-64 rounded-full bg-fuchsia-500/10 blur-3xl" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-text)]"><Sparkles className="h-3.5 w-3.5" /> Your VYRO workspace</span>
            <h2 className="mt-6 text-[28px] font-bold leading-tight tracking-[-.045em] text-[var(--text-primary)] sm:text-[44px]">Everything starts with <span className="vyro-gradient-text">one great connection.</span></h2>
            <p className="mt-4 max-w-xl text-[14px] leading-7 text-[var(--text-secondary)]">Connect a supported social account to bring profile information into VYRO. In the meantime, create posts, build campaigns and organize your calendar.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/integrations" className="btn-primary"><Link2 className="h-4 w-4" /> Connect an account <ArrowRight className="h-4 w-4" /></Link><Link href="/planner" className="btn-secondary"><CalendarDays className="h-4 w-4" /> Open calendar</Link></div>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: FileText, title: "Content studio", body: "Draft posts and store ideas in your own workspace.", href: "/studio", cta: "Create a draft" },
            { icon: CalendarDays, title: "Content planner", body: "Build a clear calendar for your upcoming content.", href: "/planner", cta: "View calendar" },
            { icon: Megaphone, title: "Campaigns", body: "Keep your campaigns and team workflow organized.", href: "/campaigns", cta: "Explore campaigns" },
          ].map(({ icon: Icon, title, body, href, cta }) => (
            <Link href={href} key={title} className="card card-hover group p-5">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)]"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-5 text-[15px] font-semibold text-[var(--text-primary)]">{title}</h3>
              <p className="mt-1.5 min-h-12 text-[12.5px] leading-5 text-[var(--text-muted)]">{body}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-text)]">{cta} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="violet">
              <Sparkles className="h-3 w-3" /> {session.workspace.name}
            </Badge>
            <DemoBadge label="Workspace" />
          </div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--text-primary)] sm:text-[28px]">
            {greeting}, {firstName}!
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Here&apos;s how your social presence is performing.{" "}
            <span className="text-[var(--text-secondary)]">
              {range.label} · {toISODate(range.from)} → {toISODate(range.to)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/analytics" className="btn-secondary btn-sm">
            <ActivityIcon className="h-3.5 w-3.5" /> View analytics
          </Link>
          <Link href="/reports" className="btn-secondary btn-sm">
            <ArrowUpRight className="h-3.5 w-3.5" /> Generate report
          </Link>
          <Link href="/studio" className="btn-primary">
            <Plus className="h-4 w-4" /> Create Content
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-[12px] text-[var(--accent-text)]">
        <Info className="h-3.5 w-3.5 shrink-0" />
        <span>
          Live social analytics and external publishing depend on connected platform APIs.
        </span>
        <Link href="/integrations" className="ml-auto shrink-0 font-semibold underline-offset-2 hover:underline">
          Manage integrations
        </Link>
      </div>

      {awaitingReview.length > 0 && (session.role === "owner" || session.role === "admin") && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-800">
          <TriangleAlert className="h-3.5 w-3.5" />
          <span>
            {awaitingReview.length} post{awaitingReview.length > 1 ? "s" : ""} waiting for your approval — including “
            {awaitingReview[0].title}”.
          </span>
          <Link href="/queue?status=in_review" className="ml-auto font-semibold underline-offset-2 hover:underline">
            Review now
          </Link>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const positive = kpi.delta >= 0;
          return (
            <Card key={kpi.label} className="card-hover overflow-hidden p-4 sm:p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[12px] font-medium text-[var(--text-muted)]">{kpi.label}</p>
                  <p className="mt-1.5 text-[25px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">{kpi.value}</p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--app-border)] bg-[var(--surface-soft)] text-[var(--text-muted)]">
                  <kpi.icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                    positive ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700",
                  )}
                >
                  {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {Math.abs(kpi.delta).toFixed(kpi.label === "Engagement rate" ? 2 : 1)}
                  {kpi.label === "Engagement rate" ? " pts" : "%"}
                </span>
                <span className="text-[10.5px] text-[var(--text-faint)]">{kpi.deltaLabel}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--text-faint)]">{kpi.exact}</p>
              <div className="mt-2.5">
                <Sparkline data={kpi.series} dataKey="value" color={kpi.color} height={40} />
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4 sm:p-5">
        <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-[14.5px] font-semibold">Performance analytics</h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              Daily reach, engagement and follower growth across your accounts · {range.label}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <DemoBadge label="Workspace data" />
            <Link href={`/analytics?range=${range.key}`} className="btn-ghost btn-sm">
              Deep dive <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        <PerformanceChart
          data={series.map((point) => ({
            label: point.label,
            reach: point.reach,
            engagement: point.engagement,
            followers: point.followers,
          }))}
          metrics={[
            { key: "reach", label: "Reach", color: "#635BDB" },
            { key: "engagement", label: "Engagement", color: "#0E9F8F" },
            { key: "followers", label: "Followers", color: "#A99BFF" },
          ]}
          height={300}
        />
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                Connected social accounts <DemoBadge label="Not connected" />
              </span>
            }
            subtitle="Authorize your accounts to view current profile information."
            action={
              <Link href="/accounts" className="btn-secondary btn-sm">
                Manage
              </Link>
            }
          />
          <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5">
            {accounts.map((account) => (
              <div key={account.id} className="rounded-xl border border-[var(--app-border)] p-3 transition hover:border-[var(--app-border)]">
                <div className="flex items-start gap-2.5">
                  <PlatformIcon platform={account.platform} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[12.5px] font-semibold text-[var(--text-primary)]">{account.displayName}</p>
                      <span
                        className={cn(
                          "h-1.5 w-1.5 shrink-0 rounded-full",
                          account.status === "demo" ? "bg-[#a99bff]" : account.status === "connected" ? "bg-emerald-500" : "bg-rose-500",
                        )}
                        title={account.status}
                      />
                    </div>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{account.handle}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-3 text-[11px]">
                  <span className="text-[var(--text-muted)]">
                    <strong className="font-semibold text-[var(--text-primary)]">{formatCompact(account.followers)}</strong> followers
                  </span>
                  <span className="text-[var(--text-muted)]">
                    <strong className="font-semibold text-[var(--text-primary)]">{Number(account.engagementRate).toFixed(1)}%</strong> eng.
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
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
                    {account.status === "demo" ? "Not connected" : account.status === "connected" ? "Connected" : "Needs attention"}
                  </span>
                  <Link href="/accounts" className="text-[11px] font-medium text-[var(--accent-text)] hover:underline">
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Upcoming posts"
            subtitle={`${upcoming.length} of ${allPosts.filter((post) => post.status === "scheduled").length} scheduled`}
            action={
              <Link href="/planner" className="btn-ghost btn-sm">
                Calendar <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="divide-y divide-[#f4f4f8] px-2 py-2">
            {upcoming.length === 0 && (
              <EmptyState
                icon={CalendarDays}
                title="Nothing scheduled yet"
                description="Create your next post and drop it into the content planner."
                action={
                  <Link href="/studio" className="btn-primary btn-sm">
                    <Plus className="h-3.5 w-3.5" /> Create content
                  </Link>
                }
              />
            )}
            {upcoming.map((post) => {
              const src = postMediaSrc(post);
              return (
                <Link
                  key={post.id}
                  href={`/studio?post=${post.id}`}
                  className="flex items-start gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[var(--surface-hover)]"
                >
                  <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[var(--app-border)] bg-[var(--surface-hover)]">
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={post.mediaThumb ?? src} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[var(--text-faint)]">
                        <CalendarDays className="h-4 w-4" />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium text-[var(--text-primary)]">{post.title}</span>
                    <span className="mt-1 flex items-center gap-1.5">
                      {post.platforms.slice(0, 3).map((platform) => (
                        <PlatformIcon key={platform} platform={platform} size="xs" />
                      ))}
                      <span className="text-[10.5px] text-[var(--text-muted)]">{formatDateTime(post.scheduledAt)}</span>
                    </span>
                    <span className="mt-1 block">
                      <StatusBadge status={post.status} />
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
          <div className="border-t border-[var(--app-border)] p-3">
            <Link href="/queue" className="btn-secondary btn-sm w-full">
              Open publishing queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Recent activity" subtitle="Publishing, campaign and inbox events across the workspace." />
          <ul className="divide-y divide-[#f4f4f8] px-2 py-2">
            {activity.map((item) => {
              const Icon = ACTIVITY_ICONS[item.type] ?? ActivityIcon;
              return (
                <li key={item.id} className="flex items-start gap-3 px-2 py-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--app-border)] bg-[var(--surface-soft)] text-[var(--accent-text)]">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium text-[var(--text-primary)]">{item.title}</p>
                    <p className="truncate text-[11.5px] text-[var(--text-muted)]">{item.description}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10.5px] text-[var(--text-faint)]">{relativeTime(item.createdAt)}</p>
                    <p className="text-[10.5px] text-[var(--text-faint)]">{item.actorName}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">Active campaigns</h2>
              <Link href="/campaigns" className="text-[11.5px] font-medium text-[var(--accent-text)] hover:underline">
                View all
              </Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {activeCampaigns.length === 0 && <p className="text-[12px] text-[var(--text-muted)]">No active campaigns.</p>}
              {activeCampaigns.map((campaign) => {
                const budget = Number(campaign.budget) || 1;
                const spend = Number(campaign.spend);
                return (
                  <Link key={campaign.id} href={`/campaigns?campaign=${campaign.id}`} className="block rounded-xl border border-[var(--app-border)] p-2.5 transition hover:border-[var(--app-border)]">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: campaign.color }} />
                      <p className="min-w-0 flex-1 truncate text-[12px] font-medium text-[var(--text-primary)]">{campaign.title}</p>
                      <span className="text-[10.5px] text-[var(--text-muted)]">{Math.round((spend / budget) * 100)}%</span>
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-hover)]">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (spend / budget) * 100)}%`, background: campaign.color }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="text-[14px] font-semibold">Workspace team</h2>
            <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">Roles are enforced on every server action.</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex -space-x-2">
                {[
                  { name: session.user.name, color: session.user.avatarColor },
                  { name: "Maya Chen", color: "#0E9F8F" },
                  { name: "Jordan Reyes", color: "#F59E0B" },
                  { name: "Priya Nair", color: "#EC4899" },
                ].map((member) => (
                  <span key={member.name} className="rounded-full border-2 border-white">
                    <Avatar name={member.name} color={member.color} />
                  </span>
                ))}
              </div>
              <span className="ml-auto flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Clock className="h-3 w-3" /> <RefreshCw className="h-3 w-3" /> Synced 9m ago
              </span>
            </div>
            <Link href="/settings?tab=team" className="btn-secondary btn-sm mt-3 w-full">
              Manage team & approvals
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
