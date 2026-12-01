import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Eye,
  MousePointerClick,
  TrendingUp,
  UserPlus,
  Users,
  ExternalLink,
  ArrowDownRight,
} from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getAccounts, getAnalytics, getAudience, getPosts } from "@/lib/data";
import { resolveRange, formatCompact, formatNumber, changePercent, cn } from "@/lib/utils";
import { Badge, Card, CardHeader, DemoBadge, EmptyState, PageHeader, PlatformIcon } from "@/components/ui";
import { AudienceBarChart, PerformanceChart, PlatformComparisonChart, SplitDonut, Sparkline } from "@/components/charts";
import { PLATFORM_META, PLATFORMS } from "@/lib/constants";
import type { Platform } from "@/db/schema";

export const dynamic = "force-dynamic";

const RANGE_TABS = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
];

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string; platform?: string }>;
}) {
  const params = await searchParams;
  const session = await requireSession();
  const range = resolveRange(params.range, params.from, params.to);
  const activePlatform = PLATFORMS.includes(params.platform as Platform) ? (params.platform as Platform) : null;

  const [analytics, accounts, posts, segments] = await Promise.all([
    getAnalytics(session.workspace.id, range),
    getAccounts(session.workspace.id),
    getPosts(session.workspace.id),
    getAudience(session.workspace.id),
  ]);

  const filteredRows = activePlatform ? analytics.rows.filter((row) => row.platform === activePlatform) : analytics.rows;
  const filteredPrevRows = analytics.rows.length ? [] : [];
  void filteredPrevRows;

  const totals = filteredRows.reduce(
    (acc, row) => ({
      reach: acc.reach + row.reach,
      impressions: acc.impressions + row.impressions,
      engagement: acc.engagement + row.engagement,
      profileVisits: acc.profileVisits + row.profileVisits,
      linkClicks: acc.linkClicks + row.linkClicks,
      postsPublished: acc.postsPublished + row.postsPublished,
      newFollowers: acc.newFollowers + row.newFollowers,
    }),
    { reach: 0, impressions: 0, engagement: 0, profileVisits: 0, linkClicks: 0, postsPublished: 0, newFollowers: 0 },
  );
  const engagementRate = totals.reach ? (totals.engagement / totals.reach) * 100 : 0;

  const dayMap = new Map<string, { reach: number; engagement: number; impressions: number; clicks: number }>();
  for (const row of filteredRows) {
    const current = dayMap.get(row.day) ?? { reach: 0, engagement: 0, impressions: 0, clicks: 0 };
    current.reach += row.reach;
    current.engagement += row.engagement;
    current.impressions += row.impressions;
    current.clicks += row.linkClicks;
    dayMap.set(row.day, current);
  }
  const series = analytics.series.map((point) => {
    const day = dayMap.get(point.date);
    return {
      label: point.label,
      reach: activePlatform ? (day?.reach ?? 0) : point.reach,
      engagement: activePlatform ? (day?.engagement ?? 0) : point.engagement,
      impressions: activePlatform ? (day?.impressions ?? 0) : point.impressions,
      followers: activePlatform ? accountFollowers(accounts, activePlatform) : point.followers,
    };
  });

  const followerGrowth = series.map((point) => ({ label: point.label, value: point.followers }));
  const comparison = analytics.platforms.map((platform) => ({
    label: PLATFORM_META[platform.platform].name,
    reach: platform.reach,
    engagement: platform.engagement,
    posts: platform.postsPublished,
  }));

  const ages = segments.filter((segment) => segment.kind === "age").map((segment) => ({ label: segment.label, value: segment.value }));
  const genders = segments.filter((segment) => segment.kind === "gender").map((segment) => ({ label: segment.label, value: segment.value }));
  const locations = segments.filter((segment) => segment.kind === "location").sort((a, b) => b.value - a.value);
  const times = segments.filter((segment) => segment.kind === "time").map((segment) => ({ label: segment.label, value: segment.value }));
  const totalFollowers = accounts.reduce((sum, account) => sum + account.followers, 0);

  const published = posts.filter((post) => post.status === "published" && post.metrics);
  const ranked = [...published].sort((a, b) => (b.metrics?.reach ?? 0) - (a.metrics?.reach ?? 0));
  const best = ranked.slice(0, 3);
  const worst = ranked.slice(-3).reverse();

  const statCards = [
    { label: "Total reach", value: formatCompact(totals.reach), icon: Eye, hint: "Unique accounts reached" },
    { label: "Impressions", value: formatCompact(totals.impressions), icon: BarChart3, hint: "Total times content appeared" },
    { label: "Engagement", value: `${engagementRate.toFixed(2)}%`, icon: TrendingUp, hint: `${formatNumber(totals.engagement)} interactions` },
    { label: "Profile visits", value: formatCompact(totals.profileVisits), icon: Users, hint: "Visits to your profiles" },
    { label: "Link clicks", value: formatCompact(totals.linkClicks), icon: MousePointerClick, hint: "Outbound clicks" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={
          <div className="mb-2 flex items-center gap-2">
            <DemoBadge label="Sample dataset" />
            <span className="text-[11.5px] text-[#858797]">Stored analytics · {analytics.rows.length} daily records in range</span>
          </div>
        }
        title="Analytics"
        description="Reach, engagement, audience and content performance from the demo workspace dataset. Filters and date ranges update every query."
        actions={
          <Link href="/reports" className="btn-primary btn-sm">
            <ArrowUpRight className="h-3.5 w-3.5" /> Build a report
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-[#e9e9f0] bg-white p-0.5">
          {RANGE_TABS.map((tab) => (
            <Link
              key={tab.key}
              href={`/analytics?range=${tab.key}${activePlatform ? `&platform=${activePlatform}` : ""}`}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition",
                range.key === tab.key ? "bg-[#f1efff] text-[#544bbd]" : "text-[#5f6172] hover:bg-[#f7f7fa]",
              )}
            >
              {tab.label}
            </Link>
          ))}
          <Link
            href={`/analytics?range=custom${activePlatform ? `&platform=${activePlatform}` : ""}`}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition",
              range.key === "custom" ? "bg-[#f1efff] text-[#544bbd]" : "text-[#5f6172] hover:bg-[#f7f7fa]",
            )}
          >
            Custom
          </Link>
        </div>
        <span className="text-[11.5px] text-[#a2a4b3]">{range.label}</span>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <Link href={`/analytics?range=${range.key}`} className={cn("chip", !activePlatform && "chip-active")}>
            All platforms
          </Link>
          {accounts.map((account) => (
            <Link
              key={account.id}
              href={`/analytics?range=${range.key}&platform=${account.platform}`}
              className={cn("chip", activePlatform === account.platform && "chip-active")}
            >
              <PlatformIcon platform={account.platform} size="xs" muted={activePlatform !== account.platform} />
              <span className="hidden sm:inline">{PLATFORM_META[account.platform].name}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
        {statCards.map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-center gap-1.5 text-[#858797]">
              <stat.icon className="h-3.5 w-3.5" />
              <p className="text-[11.5px] font-medium">{stat.label}</p>
            </div>
            <p className="mt-2 text-[21px] font-semibold tracking-[-0.025em]">{stat.value}</p>
            <p className="mt-0.5 text-[10.5px] text-[#a2a4b3]">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-[14.5px] font-semibold">
              Performance overview {activePlatform ? `· ${PLATFORM_META[activePlatform].name}` : "· all platforms"}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#858797]">Toggle metrics or switch chart style. Tooltips show exact values.</p>
          </div>
          <DemoBadge />
        </div>
        <PerformanceChart
          data={series}
          metrics={[
            { key: "reach", label: "Reach", color: "#635BDB" },
            { key: "engagement", label: "Engagement", color: "#0E9F8F" },
            { key: "impressions", label: "Impressions", color: "#F59E0B" },
          ]}
          height={320}
        />
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Platform comparison" subtitle="Reach versus engagement by connected account (sample data)." />
          <div className="p-4 pt-2 sm:p-5 sm:pt-2">
            <PlatformComparisonChart
              data={comparison}
              metrics={[
                { key: "reach", label: "Reach", color: "#635BDB" },
                { key: "engagement", label: "Engagement", color: "#A99BFF" },
              ]}
              height={260}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Follower growth" subtitle={`${formatNumber(totalFollowers)} total followers`} />
          <div className="p-4 sm:p-5">
            <Sparkline data={followerGrowth} dataKey="value" color="#635BDB" height={80} />
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#858797]">New followers</span>
                <span className="font-semibold text-emerald-700">+{formatNumber(totals.newFollowers)}</span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#858797]">Posts published</span>
                <span className="font-semibold">{formatNumber(totals.postsPublished)}</span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#858797]">Reach per post</span>
                <span className="font-semibold">
                  {formatNumber(totals.postsPublished ? totals.reach / totals.postsPublished : 0)}
                </span>
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              {analytics.platforms.slice(0, 5).map((platform) => (
                <Link
                  key={platform.platform}
                  href={`/analytics?range=${range.key}&platform=${platform.platform}`}
                  className="flex items-center gap-2 rounded-lg px-1 py-1 text-[11.5px] transition hover:bg-[#fafafc]"
                >
                  <PlatformIcon platform={platform.platform} size="xs" />
                  <span className="text-[#5f6172]">{PLATFORM_META[platform.platform].name}</span>
                  <span className="ml-auto font-medium">{formatCompact(platform.reach)}</span>
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Audience demographics" subtitle="Sample audience split · age" />
          <div className="p-4 sm:p-5">
            <SplitDonut data={ages} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Gender split" subtitle="Declared by audience where available" />
          <div className="p-4 sm:p-5">
            <SplitDonut data={genders} colors={["#0E9F8F", "#635BDB", "#D9D1FF"]} />
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#a2a4b3]">
              Demographics are aggregated sample data. VYRO never fabricates individual follower profiles.
            </p>
          </div>
        </Card>
        <Card>
          <CardHeader title="Top locations" subtitle="Follower distribution (sample)" />
          <ul className="space-y-2.5 p-4 sm:p-5">
            {locations.map((location) => (
              <li key={location.id}>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#20212b]">{location.label}</span>
                  <span className="text-[#858797]">{formatCompact(location.value)}</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f6]">
                  <div
                    className="h-full rounded-full bg-[#635bdb]"
                    style={{ width: `${Math.min(100, (location.value / (locations[0]?.value || 1)) * 100)}%` }}
                  />
                </div>
                <p className="mt-0.5 text-[10.5px] text-[#a2a4b3]">{location.sublabel}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader title="Active audience times" subtitle="Best times to publish (sample)" />
          <div className="p-4 sm:p-5">
            <AudienceBarChart data={times} color="#A99BFF" height={190} />
            <p className="mt-2 text-[10.5px] text-[#a2a4b3]">Index score based on historical engagement in the sample dataset.</p>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader
            title="Content performance"
            subtitle="Top and lowest performing published posts by reach"
            action={<Link href="/queue?status=published" className="btn-ghost btn-sm">All published <ArrowRight className="h-3.5 w-3.5" /></Link>}
          />
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-700">
                <ArrowUpRight className="h-3.5 w-3.5" /> Best performers
              </p>
              <ul className="space-y-2">
                {best.map((post) => (
                  <li key={post.id} className="rounded-lg border border-[#e9e9f0] p-2">
                    <p className="line-clamp-1 text-[11.5px] font-medium">{post.title}</p>
                    <p className="mt-0.5 text-[10.5px] text-[#858797]">
                      {formatCompact(post.metrics?.reach ?? 0)} reach · {formatCompact(post.metrics?.engagement ?? 0)} engagement
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-rose-600">
                <ArrowDownRight className="h-3.5 w-3.5" /> Needs a new angle
              </p>
              <ul className="space-y-2">
                {worst.map((post) => (
                  <li key={post.id} className="rounded-lg border border-[#e9e9f0] p-2">
                    <p className="line-clamp-1 text-[11.5px] font-medium">{post.title}</p>
                    <p className="mt-0.5 text-[10.5px] text-[#858797]">
                      {formatCompact(post.metrics?.reach ?? 0)} reach · {formatCompact(post.metrics?.engagement ?? 0)} engagement
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {published.length === 0 && <EmptyState title="No published posts in this workspace" description="Publish a post to see performance comparisons." />}
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Platform analytics"
          subtitle="Open a platform for isolated metrics and daily trends."
          action={<Badge tone="violet"><ExternalLink className="h-3 w-3" /> Demo connections</Badge>}
        />
        <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-5">
          {analytics.platforms.map((platform) => (
            <Link
              key={platform.platform}
              href={`/analytics?range=${range.key}&platform=${platform.platform}`}
              className={cn(
                "rounded-xl border p-3 transition hover:border-[#d9d1ff]",
                activePlatform === platform.platform ? "border-[#d9d1ff] bg-[#faf9ff]" : "border-[#e9e9f0]",
              )}
            >
              <PlatformIcon platform={platform.platform} />
              <p className="mt-2 text-[12.5px] font-semibold">{PLATFORM_META[platform.platform].name}</p>
              <p className="mt-1 text-[11px] text-[#858797]">{formatCompact(platform.reach)} reach</p>
              <p className="text-[11px] text-[#858797]">{platform.engagementRate.toFixed(2)}% engagement</p>
              <p className="mt-1.5 text-[10.5px] font-medium text-[#635bdb]">View platform →</p>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

function accountFollowers(accounts: { platform: Platform; followers: number }[], platform: Platform) {
  return accounts.find((account) => account.platform === platform)?.followers ?? 0;
}
