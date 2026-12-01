import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  activity,
  analyticsDaily,
  audienceSegments,
  campaigns,
  conversations,
  mediaAssets,
  mediaFolders,
  members,
  messages,
  notifications,
  postEvents,
  posts,
  reports,
  socialAccounts,
  tasks,
  users,
} from "@/db/schema";
import type { CampaignStatus, Platform, PostStatus, UserSettings } from "@/db/schema";
import { addDays, changePercent, toISODate, type DateRange } from "./utils";

export type AccountRow = typeof socialAccounts.$inferSelect;
export type CampaignRow = typeof campaigns.$inferSelect;
export type MediaRow = typeof mediaAssets.$inferSelect;
export type FolderRow = typeof mediaFolders.$inferSelect;
export type NotificationRow = typeof notifications.$inferSelect;
export type ActivityRow = typeof activity.$inferSelect;
export type ConversationRow = typeof conversations.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type ReportRow = typeof reports.$inferSelect;
export type TaskRow = typeof tasks.$inferSelect;

export type PostRow = {
  id: string;
  title: string;
  caption: string;
  hashtags: string[];
  platforms: Platform[];
  status: PostStatus;
  scheduledAt: Date | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  mediaId: string | null;
  mediaUrl: string | null;
  mediaKind: "image" | "video";
  mediaThumb: string | null;
  campaignId: string | null;
  campaignTitle: string | null;
  campaignColor: string | null;
  failureReason: string | null;
  metrics: { reach: number; impressions: number; engagement: number; clicks: number } | null;
  authorName: string | null;
  reviewedByName: string | null;
  isDemo: boolean;
};

export type AnalyticsTotals = {
  reach: number;
  impressions: number;
  engagement: number;
  followers: number;
  newFollowers: number;
  profileVisits: number;
  linkClicks: number;
  postsPublished: number;
  engagementRate: number;
};

export type SeriesPoint = {
  date: string;
  label: string;
  reach: number;
  engagement: number;
  followers: number;
  impressions: number;
  engagementRate: number;
};

export type PlatformTotals = AnalyticsTotals & { platform: Platform };

export const emptyTotals: AnalyticsTotals = {
  reach: 0,
  impressions: 0,
  engagement: 0,
  followers: 0,
  newFollowers: 0,
  profileVisits: 0,
  linkClicks: 0,
  postsPublished: 0,
  engagementRate: 0,
};

function sumRows(rows: (typeof analyticsDaily.$inferSelect)[], includeFollowers: boolean): AnalyticsTotals {
  const totals = rows.reduce(
    (acc, row) => ({
      reach: acc.reach + row.reach,
      impressions: acc.impressions + row.impressions,
      engagement: acc.engagement + row.engagement,
      followers: acc.followers,
      newFollowers: acc.newFollowers + row.newFollowers,
      profileVisits: acc.profileVisits + row.profileVisits,
      linkClicks: acc.linkClicks + row.linkClicks,
      postsPublished: acc.postsPublished + row.postsPublished,
      engagementRate: 0,
    }),
    { ...emptyTotals },
  );

  if (includeFollowers) {
    const latestByPlatform = new Map<Platform, (typeof analyticsDaily.$inferSelect)>();
    for (const row of rows) {
      const existing = latestByPlatform.get(row.platform);
      if (!existing || row.day > existing.day) latestByPlatform.set(row.platform, row);
    }
    totals.followers = [...latestByPlatform.values()].reduce((sum, row) => sum + row.followers, 0);
  }

  totals.engagementRate = totals.reach ? (totals.engagement / totals.reach) * 100 : 0;
  return totals;
}

export async function getAccounts(workspaceId: string) {
  return db
    .select()
    .from(socialAccounts)
    .where(eq(socialAccounts.workspaceId, workspaceId))
    .orderBy(desc(socialAccounts.followers));
}

export async function getAnalytics(workspaceId: string, range: DateRange) {
  const rows = await db
    .select()
    .from(analyticsDaily)
    .where(
      and(
        eq(analyticsDaily.workspaceId, workspaceId),
        gte(analyticsDaily.day, toISODate(range.prevFrom)),
        lte(analyticsDaily.day, toISODate(range.to)),
      ),
    );

  const fromIso = toISODate(range.from);
  const toIso = toISODate(range.to);
  const prevFromIso = toISODate(range.prevFrom);
  const prevToIso = toISODate(range.prevTo);

  const current = rows.filter((row) => row.day >= fromIso && row.day <= toIso);
  const previous = rows.filter((row) => row.day >= prevFromIso && row.day <= prevToIso);

  const totals = sumRows(current, true);
  const prevTotals = sumRows(previous, true);

  const byDay = new Map<string, (typeof analyticsDaily.$inferSelect)[]>();
  for (const row of current) {
    const bucket = byDay.get(row.day) ?? [];
    bucket.push(row);
    byDay.set(row.day, bucket);
  }

  const series: SeriesPoint[] = [];
  let carriedFollowers = 0;
  for (let i = 0; i < range.days; i += 1) {
    const day = addDays(range.from, i);
    const key = toISODate(day);
    const dayRows = byDay.get(key) ?? [];
    if (dayRows.length) {
      const latest = new Map<Platform, number>();
      for (const row of dayRows) latest.set(row.platform, (latest.get(row.platform) ?? 0) + row.followers);
      carriedFollowers = [...latest.values()].reduce((a, b) => a + b, 0);
    }
    const reach = dayRows.reduce((sum, row) => sum + row.reach, 0);
    const engagement = dayRows.reduce((sum, row) => sum + row.engagement, 0);
    series.push({
      date: key,
      label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(day),
      reach,
      engagement,
      followers: carriedFollowers,
      impressions: dayRows.reduce((sum, row) => sum + row.impressions, 0),
      engagementRate: reach ? Number(((engagement / reach) * 100).toFixed(2)) : 0,
    });
  }

  const platformMap = new Map<Platform, (typeof analyticsDaily.$inferSelect)[]>();
  for (const row of current) {
    const bucket = platformMap.get(row.platform) ?? [];
    bucket.push(row);
    platformMap.set(row.platform, bucket);
  }

  const platforms: PlatformTotals[] = [...platformMap.entries()]
    .map(([platform, platformRows]) => ({
      platform,
      ...sumRows(platformRows, true),
    }))
    .sort((a, b) => b.reach - a.reach);

  return { totals, prevTotals, series, platforms, rows: current };
}

export async function getPosts(workspaceId: string): Promise<PostRow[]> {
  const rows = await db
    .select({
      id: posts.id,
      title: posts.title,
      caption: posts.caption,
      hashtags: posts.hashtags,
      platforms: posts.platforms,
      status: posts.status,
      scheduledAt: posts.scheduledAt,
      publishedAt: posts.publishedAt,
      createdAt: posts.createdAt,
      updatedAt: posts.updatedAt,
      mediaId: posts.mediaId,
      mediaUrl: posts.mediaUrl,
      mediaKind: posts.mediaKind,
      mediaThumb: mediaAssets.thumbnailUrl,
      campaignId: posts.campaignId,
      campaignTitle: campaigns.title,
      campaignColor: campaigns.color,
      failureReason: posts.failureReason,
      metrics: posts.metrics,
      authorName: users.name,
      reviewedByName: sql<string | null>`null`,
      isDemo: posts.isDemo,
    })
    .from(posts)
    .leftJoin(campaigns, eq(posts.campaignId, campaigns.id))
    .leftJoin(mediaAssets, eq(posts.mediaId, mediaAssets.id))
    .leftJoin(users, eq(posts.createdBy, users.id))
    .where(eq(posts.workspaceId, workspaceId))
    .orderBy(desc(sql`coalesce(${posts.scheduledAt}, ${posts.publishedAt}, ${posts.updatedAt})`));

  return rows.map((row) => ({
    ...row,
    hashtags: row.hashtags ?? [],
    platforms: row.platforms ?? [],
    reviewedByName: null,
  }));
}

export function filterPosts(
  list: PostRow[],
  filters: {
    statuses?: PostStatus[];
    platform?: Platform | "all";
    campaignId?: string | "all";
    search?: string;
    from?: Date;
    to?: Date;
  },
) {
  const search = filters.search?.trim().toLowerCase();
  return list.filter((post) => {
    if (filters.statuses?.length && !filters.statuses.includes(post.status)) return false;
    if (filters.platform && filters.platform !== "all" && !post.platforms.includes(filters.platform)) return false;
    if (filters.campaignId && filters.campaignId !== "all" && post.campaignId !== filters.campaignId) return false;
    if (search) {
      const haystack = `${post.title} ${post.caption} ${post.campaignTitle ?? ""}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    const stamp = post.scheduledAt ?? post.publishedAt ?? post.updatedAt;
    if (filters.from && stamp < filters.from) return false;
    if (filters.to && stamp > addDays(filters.to, 1)) return false;
    return true;
  });
}

export async function getPostEvents(workspaceId: string, postId: string) {
  return db
    .select()
    .from(postEvents)
    .where(and(eq(postEvents.workspaceId, workspaceId), eq(postEvents.postId, postId)))
    .orderBy(desc(postEvents.createdAt))
    .limit(12);
}

export async function getWorkspacePostEvents(workspaceId: string, limit = 80) {
  return db
    .select()
    .from(postEvents)
    .where(eq(postEvents.workspaceId, workspaceId))
    .orderBy(desc(postEvents.createdAt))
    .limit(limit);
}

export async function getCampaigns(workspaceId: string) {
  return db.select().from(campaigns).where(eq(campaigns.workspaceId, workspaceId)).orderBy(desc(campaigns.startDate));
}

export async function getCampaignById(workspaceId: string, id: string) {
  const rows = await db
    .select()
    .from(campaigns)
    .where(and(eq(campaigns.workspaceId, workspaceId), eq(campaigns.id, id)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getMedia(workspaceId: string) {
  return db.select().from(mediaAssets).where(eq(mediaAssets.workspaceId, workspaceId)).orderBy(desc(mediaAssets.createdAt));
}

export async function getFolders(workspaceId: string) {
  return db.select().from(mediaFolders).where(eq(mediaFolders.workspaceId, workspaceId)).orderBy(asc(mediaFolders.name));
}

export async function getInbox(workspaceId: string) {
  const threads = await db
    .select()
    .from(conversations)
    .where(eq(conversations.workspaceId, workspaceId))
    .orderBy(desc(conversations.lastMessageAt));
  const allMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.workspaceId, workspaceId))
    .orderBy(asc(messages.createdAt));
  return { threads, messages: allMessages };
}

export async function getNotifications(workspaceId: string, limit = 30) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.workspaceId, workspaceId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function getActivity(workspaceId: string, limit = 8) {
  return db
    .select()
    .from(activity)
    .where(eq(activity.workspaceId, workspaceId))
    .orderBy(desc(activity.createdAt))
    .limit(limit);
}

export async function getTeam(workspaceId: string) {
  return db
    .select({
      memberId: members.id,
      role: members.role,
      status: members.status,
      joinedAt: members.createdAt,
      userId: users.id,
      name: users.name,
      email: users.email,
      initials: users.initials,
      avatarColor: users.avatarColor,
      jobTitle: users.jobTitle,
      settings: users.settings,
    })
    .from(members)
    .innerJoin(users, eq(members.userId, users.id))
    .where(eq(members.workspaceId, workspaceId))
    .orderBy(asc(members.createdAt));
}

export async function getAudience(workspaceId: string) {
  return db.select().from(audienceSegments).where(eq(audienceSegments.workspaceId, workspaceId));
}

export async function getTasks(workspaceId: string) {
  return db.select().from(tasks).where(eq(tasks.workspaceId, workspaceId)).orderBy(asc(tasks.createdAt));
}

export async function getReports(workspaceId: string) {
  return db.select().from(reports).where(eq(reports.workspaceId, workspaceId)).orderBy(desc(reports.createdAt));
}

export async function getReport(workspaceId: string, id: string) {
  const rows = await db
    .select()
    .from(reports)
    .where(and(eq(reports.workspaceId, workspaceId), eq(reports.id, id)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getShellCounts(workspaceId: string) {
  const [notifRows, threadRows, postRows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.workspaceId, workspaceId), eq(notifications.read, false))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(conversations)
      .where(and(eq(conversations.workspaceId, workspaceId), eq(conversations.unread, true))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(posts)
      .where(and(eq(posts.workspaceId, workspaceId), eq(posts.status, "scheduled"))),
  ]);

  return {
    unreadNotifications: notifRows[0]?.count ?? 0,
    unreadThreads: threadRows[0]?.count ?? 0,
    scheduledPosts: postRows[0]?.count ?? 0,
  };
}

export function campaignStats(list: PostRow[], campaignId: string) {
  const campaignPosts = list.filter((post) => post.campaignId === campaignId);
  const published = campaignPosts.filter((post) => post.status === "published");
  const metrics = published.reduce(
    (acc, post) => ({
      reach: acc.reach + (post.metrics?.reach ?? 0),
      engagement: acc.engagement + (post.metrics?.engagement ?? 0),
      clicks: acc.clicks + (post.metrics?.clicks ?? 0),
      impressions: acc.impressions + (post.metrics?.impressions ?? 0),
    }),
    { reach: 0, engagement: 0, clicks: 0, impressions: 0 },
  );
  return {
    total: campaignPosts.length,
    published: published.length,
    scheduled: campaignPosts.filter((post) => post.status === "scheduled").length,
    drafts: campaignPosts.filter((post) => post.status === "draft" || post.status === "in_review").length,
    metrics,
    engagementRate: metrics.reach ? (metrics.engagement / metrics.reach) * 100 : 0,
  };
}

export function campaignMetricsOfCampaign(list: PostRow[], campaignId: string) {
  return campaignStats(list, campaignId).metrics;
}

export const campaignStatuses: CampaignStatus[] = ["draft", "active", "paused", "completed", "archived"];

export function defaultUserSettings(settings: UserSettings | null | undefined): UserSettings {
  return (
    settings ?? {
      emailDigest: true,
      pushPublish: true,
      pushFailed: true,
      pushInbox: false,
      weeklyReport: true,
      theme: "light",
      density: "comfortable",
      reduceMotion: false,
    }
  );
}

export { changePercent };
