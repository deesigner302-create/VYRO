import "dotenv/config";
import crypto from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "./index";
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
  workspaces,
} from "./schema";
import type { Platform, PostMetrics } from "./schema";

const DEMO_PASSWORD = "vyro-demo";

function hash(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 32).toString("hex")}`;
}

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const at = (offsetDays: number, hour: number, minute = 0) => {
  const d = startOfToday();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const iso = (date: Date) => {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const PHOTOS = [
  {
    url: "https://images.pexels.com/photos/16175210/pexels-photo-16175210.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/16175210/pexels-photo-16175210.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "studio-set-build.jpg",
    credit: "Photo: Miguel De La Rosa / Pexels",
    tags: ["studio", "bts", "launch"],
  },
  {
    url: "https://images.pexels.com/photos/10217707/pexels-photo-10217707.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/10217707/pexels-photo-10217707.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "creator-shoot-01.jpg",
    credit: "Photo: Amar Preciado / Pexels",
    tags: ["creator", "collab", "camera"],
  },
  {
    url: "https://images.pexels.com/photos/20419529/pexels-photo-20419529.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/20419529/pexels-photo-20419529.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "lighting-setup.jpg",
    credit: "Photo: Lisett Kruusimäe / Pexels",
    tags: ["studio", "lighting", "bts"],
  },
  {
    url: "https://images.pexels.com/photos/5878876/pexels-photo-5878876.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/5878876/pexels-photo-5878876.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "makeup-bts.jpg",
    credit: "Photo: cottonbro studio / Pexels",
    tags: ["beauty", "aura", "bts"],
  },
  {
    url: "https://images.pexels.com/photos/12811301/pexels-photo-12811301.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/12811301/pexels-photo-12811301.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "product-styling.jpg",
    credit: "Photo: Luis Quintero / Pexels",
    tags: ["product", "aura", "styling"],
  },
  {
    url: "https://images.pexels.com/photos/27544698/pexels-photo-27544698.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/27544698/pexels-photo-27544698.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "pink-desk-flatlay.jpg",
    credit: "Photo: Deepa Nishad / Pexels",
    tags: ["flatlay", "brand", "toolkit"],
  },
  {
    url: "https://images.pexels.com/photos/5706032/pexels-photo-5706032.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/5706032/pexels-photo-5706032.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "laptop-mockup.jpg",
    credit: "Photo: kaboompics / Pexels",
    tags: ["template", "brand", "carousel"],
  },
  {
    url: "https://images.pexels.com/photos/4386357/pexels-photo-4386357.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/4386357/pexels-photo-4386357.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "desk-detail.jpg",
    credit: "Photo: alleksana / Pexels",
    tags: ["workspace", "minimal"],
  },
  {
    url: "https://images.pexels.com/photos/8251117/pexels-photo-8251117.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/8251117/pexels-photo-8251117.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "planning-notebooks.jpg",
    credit: "Photo: PNW Production / Pexels",
    tags: ["planning", "toolkit"],
  },
  {
    url: "https://images.pexels.com/photos/4087186/pexels-photo-4087186.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/4087186/pexels-photo-4087186.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "marble-desk.jpg",
    credit: "Photo: Luna Lovegood / Pexels",
    tags: ["workspace", "desk"],
  },
  {
    url: "https://images.pexels.com/photos/31292115/pexels-photo-31292115.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/31292115/pexels-photo-31292115.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "portrait-studio.jpg",
    credit: "Photo: Elif / Pexels",
    tags: ["portrait", "creator"],
  },
  {
    url: "https://images.pexels.com/photos/16671736/pexels-photo-16671736.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    thumb: "https://images.pexels.com/photos/16671736/pexels-photo-16671736.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
    name: "shoot-direction.jpg",
    credit: "Photo: Amar Preciado / Pexels",
    tags: ["creator", "direction", "bts"],
  },
];

const PLATFORM_WEIGHTS: Record<Platform, { reach: number; rate: number; newF: number; posts: number }> = {
  instagram: { reach: 2065, rate: 0.082, newF: 22, posts: 0.34 },
  tiktok: { reach: 1672, rate: 0.098, newF: 19, posts: 0.24 },
  youtube: { reach: 1320, rate: 0.052, newF: 9, posts: 0.16 },
  linkedin: { reach: 1049, rate: 0.042, newF: 7, posts: 0.16 },
  facebook: { reach: 657, rate: 0.028, newF: 4, posts: 0.1 },
};

const FOLLOWER_TOTALS: Record<Platform, number> = {
  instagram: 18420,
  tiktok: 9860,
  youtube: 5240,
  linkedin: 6180,
  facebook: 3190,
};

const METRIC_SETS: PostMetrics[] = [
  { reach: 42800, impressions: 61400, engagement: 3120, clicks: 840 },
  { reach: 31200, impressions: 44900, engagement: 2860, clicks: 610 },
  { reach: 28700, impressions: 39100, engagement: 2410, clicks: 520 },
  { reach: 24600, impressions: 33200, engagement: 1780, clicks: 470 },
  { reach: 21800, impressions: 28900, engagement: 1610, clicks: 390 },
  { reach: 18400, impressions: 24700, engagement: 1280, clicks: 320 },
  { reach: 15200, impressions: 20400, engagement: 980, clicks: 260 },
  { reach: 12400, impressions: 16800, engagement: 760, clicks: 210 },
  { reach: 9800, impressions: 13100, engagement: 580, clicks: 160 },
  { reach: 7400, impressions: 9900, engagement: 390, clicks: 110 },
  { reach: 5200, impressions: 7100, engagement: 240, clicks: 74 },
  { reach: 3900, impressions: 5100, engagement: 170, clicks: 48 },
];

export async function seedDemoWorkspace(options: { closePool?: boolean } = {}) {
  const closePool = options.closePool !== false;
  const existing = await db.select().from(workspaces).where(eq(workspaces.slug, "vyro-studio")).limit(1);
  if (existing.length && process.env.FORCE_SEED !== "1") {
    console.log("VYRO demo workspace already seeded — skipping.");
    if (closePool) await pool.end();
    return;
  }
  if (existing.length) {
    await db.delete(workspaces).where(eq(workspaces.id, existing[0].id));
    console.log("Removed previous demo workspace (cascade).");
  }

  const passwordHash = hash(DEMO_PASSWORD);

  const demoUsers = [
      {
        name: "Alex Morgan",
        email: "alex@vyro.studio",
        passwordHash,
        initials: "AM",
        avatarColor: "#635BDB",
        jobTitle: "Founder & Brand Lead",
      },
      {
        name: "Maya Chen",
        email: "maya@vyro.studio",
        passwordHash,
        initials: "MC",
        avatarColor: "#0E9F8F",
        jobTitle: "Social Strategy Lead",
      },
      {
        name: "Jordan Reyes",
        email: "jordan@vyro.studio",
        passwordHash,
        initials: "JR",
        avatarColor: "#F59E0B",
        jobTitle: "Content Designer",
      },
      {
        name: "Priya Nair",
        email: "priya@vyro.studio",
        passwordHash,
        initials: "PN",
        avatarColor: "#EC4899",
        jobTitle: "Client Stakeholder",
      },
  ];

  const insertedUsers = await db
    .insert(users)
    .values(demoUsers)
    .onConflictDoUpdate({
      target: users.email,
      set: {
        name: sql`excluded.name`,
        passwordHash: sql`excluded.password_hash`,
        initials: sql`excluded.initials`,
        avatarColor: sql`excluded.avatar_color`,
        jobTitle: sql`excluded.job_title`,
      },
    })
    .returning();

  const [alex, maya, jordan, priya] = insertedUsers;

  const renewal = startOfToday();
  renewal.setDate(renewal.getDate() + 18);

  const [workspace] = await db
    .insert(workspaces)
    .values({
      name: "Vyro Studio",
      slug: "vyro-studio",
      plan: "Studio",
      seats: 5,
      renewalDate: iso(renewal),
    })
    .returning();

  await db.insert(members).values([
    { workspaceId: workspace.id, userId: alex.id, role: "owner", status: "active" },
    { workspaceId: workspace.id, userId: maya.id, role: "admin", status: "active" },
    { workspaceId: workspace.id, userId: jordan.id, role: "editor", status: "active" },
    { workspaceId: workspace.id, userId: priya.id, role: "viewer", status: "invited" },
  ]);

  const permissions = [
    "Read account insights",
    "Read comments and messages",
    "Create and schedule content",
    "Publish to profile",
    "Manage campaigns",
  ];

  const insertedAccounts = await db
    .insert(socialAccounts)
    .values([
      {
        workspaceId: workspace.id,
        platform: "instagram",
        handle: "@vyro.studio",
        displayName: "Vyro Studio",
        followers: 18420,
        engagementRate: "8.2",
        status: "demo",
        isDemo: true,
        permissions,
        lastSyncedAt: at(0, 7, 42),
        syncNote: "Demo connection — no Meta token configured.",
      },
      {
        workspaceId: workspace.id,
        platform: "tiktok",
        handle: "@vyro",
        displayName: "Vyro",
        followers: 9860,
        engagementRate: "9.8",
        status: "demo",
        isDemo: true,
        permissions,
        lastSyncedAt: at(0, 7, 38),
        syncNote: "Demo connection — TikTok Content Posting API not linked.",
      },
      {
        workspaceId: workspace.id,
        platform: "linkedin",
        handle: "vyro-studio",
        displayName: "Vyro Studio",
        followers: 6180,
        engagementRate: "4.2",
        status: "demo",
        isDemo: true,
        permissions,
        lastSyncedAt: at(0, 7, 30),
        syncNote: "Demo connection — LinkedIn organization access pending.",
      },
      {
        workspaceId: workspace.id,
        platform: "youtube",
        handle: "@vyrostudio",
        displayName: "Vyro Studio",
        followers: 5240,
        engagementRate: "5.2",
        status: "demo",
        isDemo: true,
        permissions,
        lastSyncedAt: at(-1, 21, 10),
        syncNote: "Demo connection — YouTube Data API not configured.",
      },
      {
        workspaceId: workspace.id,
        platform: "facebook",
        handle: "vyrostudio",
        displayName: "Vyro Studio",
        followers: 3190,
        engagementRate: "2.8",
        status: "disconnected",
        isDemo: true,
        permissions: ["Read account insights"],
        lastSyncedAt: at(-4, 16, 5),
        syncNote: "Demo connection — Facebook Page token expired. Reconnect in demo mode.",
      },
    ])
    .returning();

  const folders = await db
    .insert(mediaFolders)
    .values([
      { workspaceId: workspace.id, name: "Launch assets" },
      { workspaceId: workspace.id, name: "Product photography" },
      { workspaceId: workspace.id, name: "Brand toolkit" },
      { workspaceId: workspace.id, name: "Creator collabs" },
    ])
    .returning();

  const mediaRows = await db
    .insert(mediaAssets)
    .values(
      PHOTOS.map((photo, index) => ({
        workspaceId: workspace.id,
        folderId: folders[index % folders.length].id,
        name: photo.name,
        kind: "image" as const,
        mimeType: "image/jpeg",
        sizeBytes: 380000 + index * 42000,
        url: photo.url,
        thumbnailUrl: photo.thumb,
        tags: photo.tags,
        credit: photo.credit,
        createdAt: at(-(index + 2), 11, 20),
      })),
    )
    .returning();

  const mediaIds = mediaRows.map((row) => row.id);
  const mediaUrls = mediaRows.map((row) => row.url);

  const insertedCampaigns = await db
    .insert(campaigns)
    .values([
      {
        workspaceId: workspace.id,
        title: "Summer Rebrand Launch",
        description:
          "Introduce the refreshed Vyro Studio identity with a three-week narrative across Instagram, TikTok and YouTube.",
        objective: "Awareness",
        budget: "12000",
        spend: "7350",
        startDate: iso(at(-12, 9)),
        endDate: iso(at(32, 18)),
        status: "active",
        color: "#635BDB",
        platforms: ["instagram", "tiktok", "youtube"],
        accountIds: [insertedAccounts[0].id, insertedAccounts[1].id, insertedAccounts[3].id],
      },
      {
        workspaceId: workspace.id,
        title: "Creator Collab Series",
        description:
          "Monthly takeovers with six independent creators. Each episode pairs a studio producer with a guest creator.",
        objective: "Engagement",
        budget: "8500",
        spend: "4120",
        startDate: iso(at(-25, 9)),
        endDate: iso(at(18, 18)),
        status: "active",
        color: "#0E9F8F",
        platforms: ["instagram", "tiktok", "linkedin"],
        accountIds: [insertedAccounts[0].id, insertedAccounts[1].id, insertedAccounts[2].id],
      },
      {
        workspaceId: workspace.id,
        title: "Aura Product Drop",
        description:
          "Launch campaign for the Aura line: teaser week, launch day livestream and a two-week conversion push.",
        objective: "Conversion",
        budget: "15000",
        spend: "14820",
        startDate: iso(at(-78, 9)),
        endDate: iso(at(-14, 18)),
        status: "completed",
        color: "#EC4899",
        platforms: ["instagram", "facebook", "youtube"],
        accountIds: [insertedAccounts[0].id, insertedAccounts[4].id, insertedAccounts[3].id],
      },
      {
        workspaceId: workspace.id,
        title: "Always-On Community",
        description:
          "Always-on programming: weekly prompts, community Q&A and newsletter cross-promotion across LinkedIn and Facebook.",
        objective: "Community",
        budget: "4000",
        spend: "1980",
        startDate: iso(at(-40, 9)),
        endDate: iso(at(80, 18)),
        status: "paused",
        color: "#F59E0B",
        platforms: ["linkedin", "facebook", "instagram"],
        accountIds: [insertedAccounts[2].id, insertedAccounts[4].id, insertedAccounts[0].id],
      },
    ])
    .returning();

  const publishedPosts = [
    { title: "Rebrand reveal: a new chapter for Vyro Studio", platforms: ["instagram", "linkedin"], campaign: 0, media: 0, caps: "The new VYRO is here. Same studio, sharper point of view. Swipe for the full identity system." },
    { title: "3 caption frameworks that actually convert", platforms: ["instagram"], campaign: 1, media: 6, caps: "Save this one. Three caption structures we use every week — promise, proof, prompt." },
    { title: "Aura line unboxing — ASMR cut", platforms: ["tiktok", "youtube"], campaign: 2, media: 4, caps: "No voiceover, no music. Just the sound of the Aura packaging doing its thing." },
    { title: "Behind the scenes: our content studio reset", platforms: ["instagram"], campaign: 0, media: 2, caps: "We rebuilt the set from scratch in one afternoon. Here's the full run of show." },
    { title: "Creator collab: Maya's week in the studio", platforms: ["tiktok"], campaign: 1, media: 1, caps: "Maya took over the studio for a week. Day one starts with a very honest whiteboard." },
    { title: "How we plan 90 days of content in one afternoon", platforms: ["linkedin"], campaign: 3, media: 8, caps: "Our quarterly planning ritual in four steps, plus the template we actually use." },
    { title: "Aura launch day recap", platforms: ["facebook", "instagram"], campaign: 2, media: 3, caps: "Launch day, in nine frames. Thank you to everyone who showed up." },
    { title: "The 12-asset brand toolkit we use daily", platforms: ["linkedin"], campaign: 3, media: 5, caps: "Twelve files that keep a five-person studio looking like a fifty-person studio." },
    { title: "Sunday reset: 5 prompts for next week", platforms: ["instagram"], campaign: 3, media: 7, caps: "Spend twenty minutes with these prompts and Monday gets a lot calmer." },
    { title: "What our analytics taught us about Reels", platforms: ["instagram", "youtube"], campaign: 1, media: 9, caps: "Three patterns from 90 days of short-form data — including the one that surprised us." },
    { title: "Meet the studio: Priya, client partner", platforms: ["linkedin"], campaign: 1, media: 10, caps: "Priya runs client partnerships. Her rule: clarity is a form of kindness." },
    { title: "Community Q&A highlights", platforms: ["facebook"], campaign: 3, media: 11, caps: "You asked about pricing, process and pitch decks. We answered all of it." },
  ] as const;

  const postValues = publishedPosts.map((item, index) => ({
    workspaceId: workspace.id,
    campaignId: insertedCampaigns[item.campaign].id,
    title: item.title,
    caption: item.caps,
    hashtags: ["#vyrostudio", "#creativeops", "#socialstrategy"],
    platforms: [...item.platforms] as Platform[],
    status: "published" as const,
    scheduledAt: at(-(index * 4 + 3), 10, 30),
    publishedAt: at(-(index * 4 + 3), 10, 30),
    mediaId: mediaIds[item.media],
    mediaUrl: mediaUrls[item.media],
    mediaKind: "image" as const,
    createdBy: [maya.id, jordan.id, alex.id][index % 3],
    metrics: METRIC_SETS[index],
    isDemo: true,
  }));

  const scheduledValues = [
    { title: "Aura line: the making of the campaign", platforms: ["instagram", "tiktok"] as Platform[], campaign: 2, media: 4, offset: 2, hour: 10, status: "scheduled" as const },
    { title: "Creator collab teaser — episode 3", platforms: ["tiktok"] as Platform[], campaign: 1, media: 11, offset: 3, hour: 18, status: "scheduled" as const },
    { title: "Weekly analytics digest: what worked", platforms: ["linkedin"] as Platform[], campaign: 3, media: 8, offset: 4, hour: 9, status: "approved" as const },
    { title: "Reels that feel like a conversation", platforms: ["instagram"] as Platform[], campaign: 1, media: 10, offset: 5, hour: 17, status: "scheduled" as const },
    { title: "Behind the scenes: set build timelapse", platforms: ["youtube"] as Platform[], campaign: 0, media: 2, offset: 6, hour: 12, status: "scheduled" as const },
    { title: "Community AMA — save your seat", platforms: ["linkedin", "facebook"] as Platform[], campaign: 3, media: 6, offset: 8, hour: 11, status: "in_review" as const },
    { title: "Aura restock reminder", platforms: ["facebook", "instagram"] as Platform[], campaign: 2, media: 3, offset: 9, hour: 15, status: "scheduled" as const },
    { title: "Month in review: launch learnings", platforms: ["instagram"] as Platform[], campaign: 0, media: 9, offset: 12, hour: 10, status: "scheduled" as const },
  ].map((item) => ({
    workspaceId: workspace.id,
    campaignId: insertedCampaigns[item.campaign].id,
    title: item.title,
    caption: `${item.title} — demo content prepared in the VYRO studio workspace.`,
    hashtags: ["#vyrostudio", "#contentplan"],
    platforms: item.platforms,
    status: item.status,
    scheduledAt: at(item.offset, item.hour, 0),
    mediaId: mediaIds[item.media],
    mediaUrl: mediaUrls[item.media],
    mediaKind: "image" as const,
    createdBy: jordan.id,
    isDemo: true,
  }));

  const draftValues = [
    { title: "Holiday gift guide — first cut", platforms: ["instagram"] as Platform[], media: 5, by: jordan.id },
    { title: "Creator spotlight: rough script", platforms: ["tiktok"] as Platform[], media: 1, by: maya.id },
    { title: "Newsletter teaser carousel", platforms: ["linkedin"] as Platform[], media: 6, by: jordan.id },
    { title: "Aura restock teaser", platforms: ["instagram", "facebook"] as Platform[], media: 4, by: maya.id },
    { title: "Studio tour long-form edit", platforms: ["youtube"] as Platform[], media: 0, by: alex.id },
    { title: "Two-year anniversary manifesto", platforms: ["linkedin"] as Platform[], media: 7, by: alex.id },
  ].map((item, index) => ({
    workspaceId: workspace.id,
    title: item.title,
    caption: `${item.title} — working draft. Add final copy, alt text and approvals before scheduling.`,
    hashtags: ["#draft"],
    platforms: item.platforms,
    status: "draft" as const,
    scheduledAt: index % 2 === 0 ? at(index + 3, 14, 0) : null,
    mediaId: mediaIds[item.media],
    mediaUrl: mediaUrls[item.media],
    mediaKind: "image" as const,
    createdBy: item.by,
    isDemo: true,
  }));

  const reviewValue = {
    workspaceId: workspace.id,
    campaignId: insertedCampaigns[0].id,
    title: "Brand manifesto film — 45s cut",
    caption:
      "Forty-five seconds on why we make things in public. Needs Alex's approval before we lock the Friday slot.",
    hashtags: ["#manifesto", "#brandfilm"],
    platforms: ["instagram", "youtube"] as Platform[],
    status: "in_review" as const,
    scheduledAt: at(7, 19, 0),
    mediaId: mediaIds[11],
    mediaUrl: mediaUrls[11],
    mediaKind: "image" as const,
    createdBy: jordan.id,
    isDemo: true,
  };

  const failedValue = {
    workspaceId: workspace.id,
    campaignId: insertedCampaigns[3].id,
    title: "Creator economy report — carousel",
    caption: "Six-slide summary of our creator economy survey. Retry once the demo connection is restored.",
    hashtags: ["#creatoreconomy", "#research"],
    platforms: ["linkedin"] as Platform[],
    status: "failed" as const,
    scheduledAt: at(-1, 9, 0),
    mediaId: mediaIds[6],
    mediaUrl: mediaUrls[6],
    mediaKind: "image" as const,
    createdBy: maya.id,
    failureReason: "Demo publishing mode: no LinkedIn organization token is configured for this workspace.",
    isDemo: true,
  };

  const insertedPosts = await db
    .insert(posts)
    .values([...postValues, ...scheduledValues, ...draftValues, reviewValue, failedValue])
    .returning();

  const eventValues = insertedPosts.flatMap((post) => {
    const events = [];
    if (post.status === "published") {
      events.push({
        workspaceId: workspace.id,
        postId: post.id,
        action: "published",
        message: "Published in demo mode to the sample workspace feed.",
        actorName: "VYRO Publisher",
        createdAt: at(-3, 11, 0),
      });
    }
    if (post.status === "scheduled" || post.status === "approved") {
      events.push({
        workspaceId: workspace.id,
        postId: post.id,
        action: "scheduled",
        message: "Queued for demo publishing.",
        actorName: "Jordan Reyes",
        createdAt: at(-1, 15, 30),
      });
    }
    if (post.status === "failed") {
      events.push({
        workspaceId: workspace.id,
        postId: post.id,
        action: "failed",
        message: "Demo publish attempt failed: LinkedIn organization token missing.",
        actorName: "VYRO Publisher",
        createdAt: at(-1, 9, 1),
      });
    }
    if (post.status === "in_review") {
      events.push({
        workspaceId: workspace.id,
        postId: post.id,
        action: "submitted",
        message: "Submitted for approval by Jordan Reyes.",
        actorName: "Jordan Reyes",
        createdAt: at(-2, 16, 10),
      });
    }
    return events;
  });

  await db.insert(postEvents).values(eventValues);

  // ---- Analytics: 100 days of internally consistent sample data ----
  const days = 100;
  const analyticsValues: (typeof analyticsDaily.$inferInsert)[] = [];
  const platforms = Object.keys(PLATFORM_WEIGHTS) as Platform[];
  const followersByPlatform = new Map<Platform, number[]>();
  const newFollowersByPlatform = new Map<Platform, number[]>();

  for (const platform of platforms) {
    const newFollowers: number[] = [];
    for (let i = 0; i < days; i += 1) {
      const base = PLATFORM_WEIGHTS[platform].newF;
      newFollowers.push(Math.max(1, Math.round(base * (0.72 + (i % 9) * 0.07 + (i / days) * 0.5))));
    }
    const series: number[] = new Array(days).fill(0);
    let running = FOLLOWER_TOTALS[platform];
    for (let i = days - 1; i >= 0; i -= 1) {
      series[i] = running;
      running -= newFollowers[i];
    }
    followersByPlatform.set(platform, series);
    newFollowersByPlatform.set(platform, newFollowers);
  }

  for (let i = 0; i < days; i += 1) {
    const dayDate = at(-(days - 1 - i), 12, 0);
    const day = iso(dayDate);
    const growth = 1 + ((i - (days - 1) / 2) / days) * 0.64;
    const dailyPosts = Math.max(1, Math.round(5.0 * growth) + (i % 5 === 0 ? 1 : 0));
    const allocatedPosts: Record<string, number> = {};
    let allocatedSum = 0;
    platforms.forEach((platform, index) => {
      const value =
        index === platforms.length - 1
          ? dailyPosts - allocatedSum
          : Math.floor(dailyPosts * PLATFORM_WEIGHTS[platform].posts);
      allocatedPosts[platform] = Math.max(0, value);
      allocatedSum += value;
    });
    for (const platform of platforms) {
      const weight = PLATFORM_WEIGHTS[platform];
      const seasonal = 1 + 0.13 * Math.sin((i + platform.length * 2) / 5.4);
      const reach = Math.round(weight.reach * growth * seasonal * (0.94 + ((i * 7) % 13) / 100));
      const engagement = Math.round(reach * weight.rate * (0.95 + ((i * 3) % 11) / 100));
      const followers = followersByPlatform.get(platform)?.[i] ?? FOLLOWER_TOTALS[platform];
      const newFollowers = newFollowersByPlatform.get(platform)?.[i] ?? 0;
      const postsPublished = allocatedPosts[platform] ?? 0;
      analyticsValues.push({
        workspaceId: workspace.id,
        platform,
        day,
        reach,
        impressions: Math.round(reach * 1.41),
        engagement,
        followers,
        newFollowers,
        profileVisits: Math.round(reach * 0.032),
        linkClicks: Math.round(reach * 0.013),
        postsPublished,
      });
    }
  }

  for (let i = 0; i < analyticsValues.length; i += 500) {
    await db.insert(analyticsDaily).values(analyticsValues.slice(i, i + 500));
  }

  await db.insert(audienceSegments).values([
    { workspaceId: workspace.id, kind: "location", label: "London", sublabel: "United Kingdom", value: 8420 },
    { workspaceId: workspace.id, kind: "location", label: "New York", sublabel: "United States", value: 6250 },
    { workspaceId: workspace.id, kind: "location", label: "Berlin", sublabel: "Germany", value: 3180 },
    { workspaceId: workspace.id, kind: "location", label: "Toronto", sublabel: "Canada", value: 2740 },
    { workspaceId: workspace.id, kind: "location", label: "Manchester", sublabel: "United Kingdom", value: 2140 },
    { workspaceId: workspace.id, kind: "location", label: "Sydney", sublabel: "Australia", value: 1890 },
    { workspaceId: workspace.id, kind: "age", label: "18–24", value: 27 },
    { workspaceId: workspace.id, kind: "age", label: "25–34", value: 38 },
    { workspaceId: workspace.id, kind: "age", label: "35–44", value: 21 },
    { workspaceId: workspace.id, kind: "age", label: "45–54", value: 9 },
    { workspaceId: workspace.id, kind: "age", label: "55+", value: 5 },
    { workspaceId: workspace.id, kind: "gender", label: "Women", value: 58 },
    { workspaceId: workspace.id, kind: "gender", label: "Men", value: 38 },
    { workspaceId: workspace.id, kind: "gender", label: "Not specified", value: 4 },
    { workspaceId: workspace.id, kind: "time", label: "Mon", sublabel: "6–9pm", value: 62 },
    { workspaceId: workspace.id, kind: "time", label: "Tue", sublabel: "7–10pm", value: 78 },
    { workspaceId: workspace.id, kind: "time", label: "Wed", sublabel: "12–2pm", value: 71 },
    { workspaceId: workspace.id, kind: "time", label: "Thu", sublabel: "6–9pm", value: 88 },
    { workspaceId: workspace.id, kind: "time", label: "Fri", sublabel: "4–7pm", value: 74 },
    { workspaceId: workspace.id, kind: "time", label: "Sat", sublabel: "10am–1pm", value: 55 },
    { workspaceId: workspace.id, kind: "time", label: "Sun", sublabel: "7–10pm", value: 66 },
  ]);

  const insertedThreads = await db
    .insert(conversations)
    .values([
      { workspaceId: workspace.id, platform: "instagram", type: "comment", participantName: "Nina Patel", participantHandle: "@nina.builds", avatarColor: "#635BDB", preview: "This rebrand is so clean. Is the typeface custom?", lastMessageAt: at(0, 8, 12) },
      { workspaceId: workspace.id, platform: "instagram", type: "message", participantName: "Theo Marsh", participantHandle: "@theo.studio", avatarColor: "#0E9F8F", preview: "Can I get the media kit for the Aura collab?", lastMessageAt: at(0, 7, 5) },
      { workspaceId: workspace.id, platform: "tiktok", type: "comment", participantName: "Mara Silva", participantHandle: "@itsmara", avatarColor: "#EC4899", preview: "the transition at 0:04 went HARD", lastMessageAt: at(0, 6, 40) },
      { workspaceId: workspace.id, platform: "linkedin", type: "message", participantName: "Priya Menon", participantHandle: "priya-menon", avatarColor: "#F59E0B", preview: "Sharing this with our marketing team — great framework.", lastMessageAt: at(-1, 17, 22), unread: false },
      { workspaceId: workspace.id, platform: "facebook", type: "comment", participantName: "Daniel Osei", participantHandle: "daniel.osei", avatarColor: "#3B82F6", preview: "Where do we sign up for the June workshop?", lastMessageAt: at(-1, 14, 5) },
      { workspaceId: workspace.id, platform: "youtube", type: "comment", participantName: "Creator Lab", participantHandle: "@creatorlab", avatarColor: "#EF4444", preview: "Would love a follow-up on the analytics stack.", lastMessageAt: at(-2, 19, 48) },
      { workspaceId: workspace.id, platform: "linkedin", type: "mention", participantName: "Rachel Kim", participantHandle: "rachel-kim", avatarColor: "#8B5CF6", preview: "Worth a read from @Vyro Studio on 90-day planning.", lastMessageAt: at(-2, 11, 12), unread: false },
      { workspaceId: workspace.id, platform: "instagram", type: "comment", participantName: "Leo Ferrari", participantHandle: "@artbyleo", avatarColor: "#14B8A6", preview: "How long did the set build take?", lastMessageAt: at(-3, 9, 30) },
      { workspaceId: workspace.id, platform: "tiktok", type: "message", participantName: "Jules Adeyemi", participantHandle: "@jules.creates", avatarColor: "#6366F1", preview: "Collab idea: 30-day content sprint?", lastMessageAt: at(-3, 20, 15), unread: false },
      { workspaceId: workspace.id, platform: "facebook", type: "message", participantName: "Amara Diallo", participantHandle: "amara.diallo", avatarColor: "#D946EF", preview: "Billing question about the Studio plan.", lastMessageAt: at(-4, 10, 2), unread: false, archived: true },
    ])
    .returning();

  await db.insert(messages).values([
    { workspaceId: workspace.id, conversationId: insertedThreads[0].id, authorName: "Nina Patel", body: "This rebrand is so clean. Is the typeface custom?", createdAt: at(0, 8, 12) },
    { workspaceId: workspace.id, conversationId: insertedThreads[0].id, authorName: "Vyro Studio", authorType: "team", body: "Thank you! It's a modified grotesque we licensed for the wordmark.", createdAt: at(0, 8, 30) },
    { workspaceId: workspace.id, conversationId: insertedThreads[1].id, authorName: "Theo Marsh", body: "Hey! Can I get the media kit for the Aura collab? Planning a feature next week.", createdAt: at(0, 7, 5) },
    { workspaceId: workspace.id, conversationId: insertedThreads[2].id, authorName: "Mara Silva", body: "the transition at 0:04 went HARD. who edited this?", createdAt: at(0, 6, 40) },
    { workspaceId: workspace.id, conversationId: insertedThreads[3].id, authorName: "Priya Menon", body: "Sharing this with our marketing team — great framework. Do you run workshops?", createdAt: at(-1, 17, 22) },
    { workspaceId: workspace.id, conversationId: insertedThreads[3].id, authorName: "Alex Morgan", authorType: "team", body: "We do — I'll send the workshop outline over tomorrow.", createdAt: at(-1, 17, 40) },
    { workspaceId: workspace.id, conversationId: insertedThreads[4].id, authorName: "Daniel Osei", body: "Where do we sign up for the June workshop?", createdAt: at(-1, 14, 5) },
    { workspaceId: workspace.id, conversationId: insertedThreads[5].id, authorName: "Creator Lab", body: "Would love a follow-up on the analytics stack. Which tool do you pull reach from?", createdAt: at(-2, 19, 48) },
    { workspaceId: workspace.id, conversationId: insertedThreads[6].id, authorName: "Rachel Kim", body: "Worth a read from @Vyro Studio on planning 90 days of content in one afternoon.", createdAt: at(-2, 11, 12) },
    { workspaceId: workspace.id, conversationId: insertedThreads[7].id, authorName: "Leo Ferrari", body: "How long did the set build take?", createdAt: at(-3, 9, 30) },
    { workspaceId: workspace.id, conversationId: insertedThreads[8].id, authorName: "Jules Adeyemi", body: "Collab idea: 30-day content sprint. I'd film the creator side, you cut the studio side.", createdAt: at(-3, 20, 15) },
    { workspaceId: workspace.id, conversationId: insertedThreads[9].id, authorName: "Amara Diallo", body: "Billing question about the Studio plan — is the annual rate locked for two seats?", createdAt: at(-4, 10, 2) },
  ]);

  await db.insert(notifications).values([
    { workspaceId: workspace.id, type: "failure", title: "Publishing failed", body: "“Creator economy report — carousel” could not publish in demo mode. Retry from the queue.", href: "/queue", createdAt: at(0, 9, 2) },
    { workspaceId: workspace.id, type: "inbox", title: "2 new comments on Instagram", body: "Nina Patel and Leo Ferrari commented on your latest posts.", href: "/inbox", createdAt: at(0, 8, 14) },
    { workspaceId: workspace.id, type: "schedule", title: "8 posts scheduled this week", body: "Your next publish is “Aura line: the making of the campaign”.", href: "/queue", createdAt: at(-1, 18, 5) },
    { workspaceId: workspace.id, type: "account", title: "Facebook demo connection needs attention", body: "The demo Facebook Page token expired. Reconnect to keep insights flowing.", href: "/accounts", read: true, createdAt: at(-1, 16, 10) },
    { workspaceId: workspace.id, type: "campaign", title: "Summer Rebrand Launch updated", body: "Maya added three assets and moved the YouTube slot to Friday.", href: "/campaigns", read: true, createdAt: at(-2, 12, 45) },
    { workspaceId: workspace.id, type: "publish", title: "Post published (demo)", body: "“What our analytics taught us about Reels” was published to the demo feed.", href: "/queue", read: true, createdAt: at(-3, 10, 31) },
    { workspaceId: workspace.id, type: "team", title: "Jordan submitted content for review", body: "“Brand manifesto film — 45s cut” is waiting for approval.", href: "/queue", createdAt: at(-2, 16, 12) },
    { workspaceId: workspace.id, type: "campaign", title: "Creator Collab Series at 48% budget", body: "You've spent $4,120 of $8,500 with six posts remaining.", href: "/campaigns", read: true, createdAt: at(-5, 9, 20) },
  ]);

  await db.insert(activity).values([
    { workspaceId: workspace.id, actorName: "VYRO Publisher", type: "publish", title: "Post published to Instagram", description: "“What our analytics taught us about Reels” · demo mode", createdAt: at(0, 9, 8) },
    { workspaceId: workspace.id, actorName: "Nina Patel", type: "comment", title: "New comment received", description: "Instagram · “Is the typeface custom?”", createdAt: at(0, 8, 12) },
    { workspaceId: workspace.id, actorName: "Maya Chen", type: "campaign", title: "Campaign updated", description: "Summer Rebrand Launch · budget moved to YouTube", createdAt: at(-1, 15, 32) },
    { workspaceId: workspace.id, actorName: "Jordan Reyes", type: "schedule", title: "Scheduled post edited", description: "“Aura line: the making of the campaign” · +1 day", createdAt: at(-1, 11, 4) },
    { workspaceId: workspace.id, actorName: "Alex Morgan", type: "account", title: "Account reconnected (demo)", description: "Instagram @vyro.studio · demo connection", createdAt: at(-2, 9, 26) },
    { workspaceId: workspace.id, actorName: "Priya Nair", type: "team", title: "New team member invited", description: "Viewer access · pending acceptance", createdAt: at(-3, 14, 55) },
  ]);

  await db.insert(tasks).values([
    { workspaceId: workspace.id, title: "Finalise Aura launch captions", assigneeId: jordan.id, dueDate: iso(at(2, 12)), status: "doing", postId: insertedPosts[12]?.id },
    { workspaceId: workspace.id, title: "Approve brand manifesto film", assigneeId: alex.id, dueDate: iso(at(1, 12)), status: "todo", postId: insertedPosts.find((p) => p.status === "in_review")?.id },
    { workspaceId: workspace.id, title: "Upload creator collab stills", assigneeId: jordan.id, dueDate: iso(at(4, 12)), status: "done" },
    { workspaceId: workspace.id, title: "Send July client report", assigneeId: maya.id, dueDate: iso(at(6, 12)), status: "todo" },
  ]);

  const reportTotals = {
    reach: 248612,
    engagement: 16954,
    followers: 42890,
    clicks: 3240,
    impressions: 350114,
  };

  await db.insert(reports).values({
    workspaceId: workspace.id,
    name: "Monthly social performance — sample workspace",
    periodStart: iso(at(-29, 9)),
    periodEnd: iso(at(0, 9)),
    platforms: ["instagram", "tiktok", "youtube", "linkedin", "facebook"],
    metrics: ["reach", "engagement", "followers", "clicks"],
    createdByName: "Alex Morgan",
    snapshot: {
      totals: reportTotals,
      rows: [
        { label: "Instagram", reach: 92180, engagement: 7560, followers: 18420, clicks: 1180 },
        { label: "TikTok", reach: 74620, engagement: 7310, followers: 9860, clicks: 910 },
        { label: "YouTube", reach: 39740, engagement: 2060, followers: 5240, clicks: 520 },
        { label: "LinkedIn", reach: 28420, engagement: 1190, followers: 6180, clicks: 420 },
        { label: "Facebook", reach: 13652, engagement: 382, followers: 3190, clicks: 210 },
      ],
      notes:
        "Generated from the VYRO sample workspace dataset. Demo connections are not backed by live platform APIs.",
    },
  });

  console.log(`Seeded VYRO demo workspace with ${insertedPosts.length} posts and ${analyticsValues.length} analytics rows.`);
  console.log(`Demo login: alex@vyro.studio / ${DEMO_PASSWORD} (owner)`);
  if (closePool) await pool.end();
}

const isDirectRun = process.argv[1] ? /(^|\/)seed\.(ts|js|mjs)$/.test(process.argv[1]) : false;

if (isDirectRun) {
  seedDemoWorkspace().catch(async (error) => {
    console.error(error);
    await pool.end();
    process.exit(1);
  });
}
