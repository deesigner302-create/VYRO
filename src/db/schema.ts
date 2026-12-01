import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export type Platform = "instagram" | "facebook" | "tiktok" | "youtube" | "linkedin";
export type MemberRole = "owner" | "admin" | "editor" | "viewer";
export type PostStatus = "draft" | "in_review" | "approved" | "scheduled" | "published" | "failed";
export type CampaignStatus = "draft" | "active" | "paused" | "completed" | "archived";
export type AccountStatus = "demo" | "connected" | "disconnected" | "error";

export type UserSettings = {
  emailDigest: boolean;
  pushPublish: boolean;
  pushFailed: boolean;
  pushInbox: boolean;
  weeklyReport: boolean;
  theme: "light" | "dim";
  density: "comfortable" | "compact";
  reduceMotion: boolean;
};

export type WorkspaceSettings = {
  timezone: string;
  weekStart: "monday" | "sunday";
  approvalRequired: boolean;
  defaultPlatforms: string[];
  brandColor: string;
};

export type PostMetrics = {
  reach: number;
  impressions: number;
  engagement: number;
  clicks: number;
};

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  initials: text("initials").notNull(),
  avatarColor: text("avatar_color").notNull().default("#635BDB"),
  jobTitle: text("job_title").notNull().default("Team member"),
  settings: jsonb("settings")
    .$type<UserSettings>()
    .notNull()
    .default(
      sql`'{"emailDigest":true,"pushPublish":true,"pushFailed":true,"pushInbox":false,"weeklyReport":true,"theme":"light","density":"comfortable","reduceMotion":false}'::jsonb`,
    ),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("Studio"),
  seats: integer("seats").notNull().default(5),
  renewalDate: date("renewal_date"),
  settings: jsonb("settings")
    .$type<WorkspaceSettings>()
    .notNull()
    .default(
      sql`'{"timezone":"Europe/London","weekStart":"monday","approvalRequired":true,"defaultPlatforms":["instagram","linkedin"],"brandColor":"#635BDB"}'::jsonb`,
    ),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const members = pgTable(
  "members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<MemberRole>().notNull().default("viewer"),
    status: text("status").$type<"active" | "invited" | "suspended">().notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("members_workspace_user_idx").on(t.workspaceId, t.userId)],
);

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const socialAccounts = pgTable(
  "social_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    platform: text("platform").$type<Platform>().notNull(),
    handle: text("handle").notNull(),
    displayName: text("display_name").notNull(),
    followers: integer("followers").notNull().default(0),
    engagementRate: numeric("engagement_rate").notNull().default("0"),
    status: text("status").$type<AccountStatus>().notNull().default("demo"),
    isDemo: boolean("is_demo").notNull().default(true),
    permissions: jsonb("permissions").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    syncNote: text("sync_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("social_accounts_workspace_idx").on(t.workspaceId)],
);

// Real Instagram access tokens are stored only in this server-only table,
// encrypted with VYRO_TOKEN_ENCRYPTION_KEY (never sent to client components).
export const instagramCredentials = pgTable("instagram_credentials", {
  accountId: uuid("account_id").primaryKey().references(() => socialAccounts.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  instagramUserId: text("instagram_user_id").notNull(),
  encryptedToken: text("encrypted_token").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mediaFolders = pgTable("media_folders", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => mediaFolders.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    kind: text("kind").$type<"image" | "video">().notNull().default("image"),
    mimeType: text("mime_type").notNull().default("image/jpeg"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    url: text("url"),
    thumbnailUrl: text("thumbnail_url"),
    data: text("data"),
    tags: jsonb("tags").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    credit: text("credit"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_assets_workspace_idx").on(t.workspaceId)],
);

export const campaigns = pgTable(
  "campaigns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    objective: text("objective").notNull().default("Awareness"),
    budget: numeric("budget").notNull().default("0"),
    spend: numeric("spend").notNull().default("0"),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    status: text("status").$type<CampaignStatus>().notNull().default("draft"),
    color: text("color").notNull().default("#635BDB"),
    platforms: jsonb("platforms").$type<Platform[]>().notNull().default(sql`'[]'::jsonb`),
    accountIds: jsonb("account_ids").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("campaigns_workspace_idx").on(t.workspaceId)],
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    caption: text("caption").notNull().default(""),
    hashtags: jsonb("hashtags").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    platforms: jsonb("platforms").$type<Platform[]>().notNull().default(sql`'[]'::jsonb`),
    status: text("status").$type<PostStatus>().notNull().default("draft"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    mediaId: uuid("media_id").references(() => mediaAssets.id, { onDelete: "set null" }),
    mediaUrl: text("media_url"),
    mediaKind: text("media_kind").$type<"image" | "video">().notNull().default("image"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    failureReason: text("failure_reason"),
    isDemo: boolean("is_demo").notNull().default(true),
    metrics: jsonb("metrics").$type<PostMetrics | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("posts_workspace_idx").on(t.workspaceId), index("posts_scheduled_idx").on(t.scheduledAt)],
);

export const postEvents = pgTable(
  "post_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    message: text("message").notNull(),
    actorName: text("actor_name").notNull().default("VYRO"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("post_events_post_idx").on(t.postId)],
);

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    platform: text("platform").$type<Platform>().notNull(),
    type: text("type").$type<"comment" | "message" | "mention">().notNull().default("comment"),
    participantName: text("participant_name").notNull(),
    participantHandle: text("participant_handle").notNull(),
    avatarColor: text("avatar_color").notNull().default("#A99BFF"),
    preview: text("preview").notNull().default(""),
    unread: boolean("unread").notNull().default(true),
    archived: boolean("archived").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(true),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("conversations_workspace_idx").on(t.workspaceId)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    authorType: text("author_type").$type<"audience" | "team">().notNull().default("audience"),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    type: text("type")
      .$type<"publish" | "failure" | "schedule" | "campaign" | "account" | "inbox" | "team">()
      .notNull()
      .default("schedule"),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    href: text("href"),
    read: boolean("read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_workspace_idx").on(t.workspaceId)],
);

export const activity = pgTable(
  "activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    actorName: text("actor_name").notNull().default("VYRO"),
    type: text("type")
      .$type<"publish" | "campaign" | "schedule" | "comment" | "account" | "team">()
      .notNull()
      .default("schedule"),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_workspace_idx").on(t.workspaceId)],
);

export const analyticsDaily = pgTable(
  "analytics_daily",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    platform: text("platform").$type<Platform>().notNull(),
    day: date("day").notNull(),
    reach: integer("reach").notNull().default(0),
    impressions: integer("impressions").notNull().default(0),
    engagement: integer("engagement").notNull().default(0),
    followers: integer("followers").notNull().default(0),
    newFollowers: integer("new_followers").notNull().default(0),
    profileVisits: integer("profile_visits").notNull().default(0),
    linkClicks: integer("link_clicks").notNull().default(0),
    postsPublished: integer("posts_published").notNull().default(0),
  },
  (t) => [index("analytics_workspace_day_idx").on(t.workspaceId, t.day)],
);

export const audienceSegments = pgTable(
  "audience_segments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    kind: text("kind").$type<"age" | "gender" | "location" | "time">().notNull(),
    label: text("label").notNull(),
    sublabel: text("sublabel").notNull().default(""),
    value: integer("value").notNull().default(0),
    platform: text("platform").$type<Platform | "all">().notNull().default("all"),
  },
  (t) => [index("audience_segments_workspace_idx").on(t.workspaceId)],
);

export const tasks = pgTable("tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  assigneeId: uuid("assignee_id").references(() => users.id, { onDelete: "set null" }),
  dueDate: date("due_date"),
  status: text("status").$type<"todo" | "doing" | "done">().notNull().default("todo"),
  postId: uuid("post_id").references(() => posts.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  platforms: jsonb("platforms").$type<Platform[]>().notNull().default(sql`'[]'::jsonb`),
  metrics: jsonb("metrics").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  createdByName: text("created_by_name").notNull().default("Alex Morgan"),
  snapshot: jsonb("snapshot")
    .$type<{
      totals: Record<string, number>;
      rows: { label: string; reach: number; engagement: number; followers: number; clicks: number }[];
      notes: string;
    }>()
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Billing data is written only after a Paddle-signed webhook is verified.
// Never treat a checkout redirect or a client-supplied plan as payment confirmation.
export const billingCheckoutIntents = pgTable("billing_checkout_intents", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  requestedBy: uuid("requested_by").references(() => users.id, { onDelete: "set null" }),
  plan: text("plan").notNull(),
  priceId: text("price_id").notNull(),
  transactionId: text("transaction_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("billing_intents_workspace_idx").on(t.workspaceId)]);

export const billingSubscriptions = pgTable("billing_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  paddleSubscriptionId: text("paddle_subscription_id").notNull().unique(),
  paddleCustomerId: text("paddle_customer_id").notNull(),
  plan: text("plan").notNull(),
  priceId: text("price_id").notNull(),
  status: text("status").notNull(),
  periodEnd: timestamp("period_end", { withTimezone: true }),
  eventOccurredAt: timestamp("event_occurred_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("billing_subscriptions_workspace_idx").on(t.workspaceId)]);

export const billingWebhookEvents = pgTable("billing_webhook_events", {
  eventId: text("event_id").primaryKey(),
  eventType: text("event_type").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});
