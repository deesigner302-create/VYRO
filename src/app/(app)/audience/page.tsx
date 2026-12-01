import { ConnectionPrompt } from "@/components/connection-prompt";
import Link from "next/link";
import { ArrowUpRight, Globe2, Info, UserPlus, Users, ShieldAlert, Clock } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getAccounts, getAnalytics, getAudience, getPosts } from "@/lib/data";
import { resolveRange, formatCompact, formatNumber, changePercent } from "@/lib/utils";
import { PLATFORM_META } from "@/lib/constants";
import { Badge, Card, CardHeader, DemoBadge, EmptyState, PageHeader, PlatformIcon, Progress } from "@/components/ui";
import { AudienceBarChart, PerformanceChart, SplitDonut, Sparkline } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function AudiencePage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const session = await requireSession();
  const range = resolveRange(params.range, params.from, params.to);
  const [accounts, analytics, segments, posts] = await Promise.all([
    getAccounts(session.workspace.id),
    getAnalytics(session.workspace.id, range),
    getAudience(session.workspace.id),
    getPosts(session.workspace.id),
  ]);

  const totalFollowers = accounts.reduce((sum, account) => sum + account.followers, 0);
  const netGrowth = analytics.totals.newFollowers;
  const growthDelta = changePercent(analytics.totals.newFollowers, analytics.prevTotals.newFollowers);
  const ages = segments.filter((segment) => segment.kind === "age").map((segment) => ({ label: segment.label, value: segment.value }));
  const genders = segments.filter((segment) => segment.kind === "gender").map((segment) => ({ label: segment.label, value: segment.value }));
  const locations = segments.filter((segment) => segment.kind === "location").sort((a, b) => b.value - a.value);
  const times = segments.filter((segment) => segment.kind === "time").map((segment) => ({ label: segment.label, value: segment.value }));
  const published = posts.filter((post) => post.status === "published");

  const growthSeries = analytics.series.map((point) => ({ label: point.label, value: point.followers }));
  const engagementSeries = analytics.series.map((point) => ({
    label: point.label,
    engagement: point.engagement,
    reach: point.reach,
  }));

  if (!accounts.some((account) => !account.isDemo && account.status === "connected")) {
    return <ConnectionPrompt title="Audience" description="Understand the people behind your social presence." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={
          <div className="mb-2 flex items-center gap-2">
            <DemoBadge label="Audience insights" />
            <span className="text-[11.5px] text-[var(--text-muted)]">Aggregated metrics only · no individual follower records</span>
          </div>
        }
        title="Audience"
        description="Follower growth, engagement trends, demographics and activity patterns from the workspace dataset."
        actions={
          <Link href="/reports" className="btn-secondary btn-sm">
            <ArrowUpRight className="h-3.5 w-3.5" /> Export audience data
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total followers", value: formatNumber(totalFollowers), hint: "Across connected accounts", icon: Users },
          { label: "New followers", value: `+${formatNumber(netGrowth)}`, hint: `${changePercent(netGrowth, analytics.prevTotals.newFollowers).toFixed(1)}% vs previous`, icon: UserPlus },
          { label: "Growth rate", value: `${((netGrowth / Math.max(totalFollowers - netGrowth, 1)) * 100).toFixed(2)}%`, hint: `Last ${range.days} days`, icon: Globe2 },
          { label: "Engaged accounts", value: formatCompact(analytics.totals.engagement), hint: "Interactions in range", icon: ArrowUpRight },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11.5px] font-medium text-[var(--text-muted)]">{stat.label}</p>
              <stat.icon className="h-3.5 w-3.5 text-[var(--text-faint)]" />
            </div>
            <p className="mt-1.5 text-[22px] font-semibold tracking-[-0.02em]">{stat.value}</p>
            <p className="mt-0.5 text-[10.5px] text-[var(--text-faint)]">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Audience growth"
            subtitle={`Follower count across your accounts · ${range.label}`}
            action={<Badge tone={growthDelta >= 0 ? "success" : "danger"}>{growthDelta >= 0 ? "+" : ""}{growthDelta.toFixed(1)}% new followers</Badge>}
          />
          <div className="p-4 pt-3 sm:p-5 sm:pt-3">
            <Sparkline data={growthSeries} dataKey="value" color="#635BDB" height={90} />
            <div className="mt-4">
              <PerformanceChart
                data={engagementSeries}
                metrics={[
                  { key: "engagement", label: "Engagement", color: "#0E9F8F" },
                  { key: "reach", label: "Reach", color: "#635BDB" },
                ]}
                height={190}
                initialMetric="engagement"
              />
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Platform distribution" subtitle="Followers by platform" />
          <div className="space-y-2.5 p-4 sm:p-5">
            {accounts.map((account) => (
              <div key={account.id}>
                <div className="flex items-center gap-2 text-[11.5px]">
                  <PlatformIcon platform={account.platform} size="xs" />
                  <span className="text-[var(--text-secondary)]">{PLATFORM_META[account.platform].name}</span>
                  <span className="ml-auto font-medium">{formatCompact(account.followers)}</span>
                </div>
                <div className="mt-1"><Progress value={(account.followers / (totalFollowers || 1)) * 100} /></div>
              </div>
            ))}
            <p className="pt-1 text-[10.5px] text-[var(--text-faint)]">Follower distribution requires verified account insights.</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader title="Age breakdown" subtitle="Audience demographics" />
          <div className="p-4 sm:p-5"><SplitDonut data={ages} /></div>
        </Card>
        <Card>
          <CardHeader title="Gender split" subtitle="Declared where available" />
          <div className="p-4 sm:p-5"><SplitDonut data={genders} colors={["#0E9F8F", "#635BDB", "#D9D1FF"]} /></div>
        </Card>
        <Card>
          <CardHeader title="Active times" subtitle="Engagement index by weekday" />
          <div className="p-4 sm:p-5"><AudienceBarChart data={times} color="#A99BFF" height={200} /></div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Top locations" subtitle="Follower distribution by city" action={<Badge><Globe2 className="h-3 w-3" /> Account data</Badge>} />
          <ul className="space-y-2.5 p-4 sm:p-5">
            {locations.map((location) => (
              <li key={location.id} className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-[10px] font-semibold text-[var(--accent-text)]">
                  {location.label.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-medium text-[var(--text-primary)]">{location.label}</span>
                    <span className="text-[var(--text-muted)]">{formatNumber(location.value)}</span>
                  </div>
                  <div className="mt-1"><Progress value={(location.value / (locations[0]?.value || 1)) * 100} /></div>
                </div>
                <span className="w-16 text-right text-[10px] text-[var(--text-faint)]">{location.sublabel}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Follower records" subtitle="Requires an integration with profile-level permissions" />
          <div className="p-2 sm:p-3">
            <div className="mb-2 flex items-start gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-[11.5px] text-[var(--accent-text)]">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                VYRO does not fabricate personal follower information. A searchable audience record view appears only when
                a connected platform grants the required profile permissions.
              </span>
            </div>
            <EmptyState
              icon={Info}
              title="No individual audience records available"
              description="The workspace is running with platform connections that expose aggregate metrics only. Connect a real account with profile permissions to enable this view."
              action={<Link href="/integrations" className="btn-secondary btn-sm">Review integrations</Link>}
            />
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--text-muted)]">
          <Clock className="h-3.5 w-3.5" />
          <span>
            Audience data refreshes with the {range.label.toLowerCase()} range selection. Published post count in range:{" "}
            {formatNumber(analytics.totals.postsPublished)} · published library posts: {published.length}.
          </span>
          <Link href={`/analytics?range=${range.key}`} className="ml-auto chip">Open analytics</Link>
        </div>
      </Card>
    </div>
  );
}
