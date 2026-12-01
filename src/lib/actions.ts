"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  activity,
  analyticsDaily,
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
  sessions,
  socialAccounts,
  tasks,
  users,
  workspaces,
} from "@/db/schema";
import type { CampaignStatus, MemberRole, Platform, PostStatus } from "@/db/schema";
import { authorize, done, fail, hashPassword, verifyPassword, type ActionResult } from "./auth";
import { PLATFORMS } from "./constants";
import { toISODate } from "./utils";

function refresh() {
  revalidatePath("/", "layout");
}

function isPlatform(value: string): value is Platform {
  return (PLATFORMS as string[]).includes(value);
}

async function logPostEvent(workspaceId: string, postId: string, action: string, message: string, actorName: string) {
  await db.insert(postEvents).values({ workspaceId, postId, action, message, actorName });
}

async function notify(
  workspaceId: string,
  type: "publish" | "failure" | "schedule" | "campaign" | "account" | "inbox" | "team",
  title: string,
  body: string,
  href: string,
) {
  await db.insert(notifications).values({ workspaceId, type, title, body, href });
}

async function logActivity(
  workspaceId: string,
  actorName: string,
  type: "publish" | "campaign" | "schedule" | "comment" | "account" | "team",
  title: string,
  description: string,
) {
  await db.insert(activity).values({ workspaceId, actorName, type, title, description });
}

/* ---------------------------------- Posts --------------------------------- */

type PostPayload = {
  id?: string;
  title: string;
  caption: string;
  hashtags: string;
  platforms: string[];
  mediaId?: string | null;
  scheduledAt?: string | null;
  campaignId?: string | null;
  mode: "draft" | "schedule" | "publish";
};

export async function savePost(payload: PostPayload): Promise<ActionResult> {
  const auth = await authorize("editor", "create or edit content");
  if (auth.error) return auth.error;
  const { ctx } = auth;

  const title = payload.title.trim();
  const caption = payload.caption.trim();
  const platforms = payload.platforms.filter(isPlatform);

  if (title.length < 3) return fail("Add a title with at least 3 characters so your team can find this post.");
  if (caption.length < 5) return fail("Add a caption before saving. Captions need at least 5 characters.");
  if (caption.length > 2200) return fail("Captions are limited to 2,200 characters.");
  if (!platforms.length) return fail("Select at least one social account before continuing.");

  const scheduledAt = payload.scheduledAt ? new Date(payload.scheduledAt) : null;
  if (payload.mode !== "draft" && (!scheduledAt || Number.isNaN(scheduledAt.getTime()))) {
    return fail("Choose a valid date and time to schedule this post.");
  }
  if (payload.mode === "schedule" && scheduledAt && scheduledAt.getTime() < Date.now() - 60000) {
    return fail("Scheduled time is in the past. Pick a future date and time.");
  }

  let mediaId = payload.mediaId ?? null;
  let mediaUrl: string | null = null;
  let mediaKind: "image" | "video" = "image";
  if (mediaId) {
    const asset = await db
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.workspaceId, ctx.workspace.id), eq(mediaAssets.id, mediaId)))
      .limit(1);
    if (!asset[0]) {
      mediaId = null;
    } else {
      mediaUrl = asset[0].url ?? `/api/media/${asset[0].id}`;
      mediaKind = asset[0].kind;
    }
  }

  let campaignId = payload.campaignId ?? null;
  if (campaignId) {
    const campaign = await db
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(and(eq(campaigns.workspaceId, ctx.workspace.id), eq(campaigns.id, campaignId)))
      .limit(1);
    if (!campaign[0]) campaignId = null;
  }

  const hashtagList = payload.hashtags
    .split(/[\s,]+/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
    .slice(0, 30);

  const approvalRequired = ctx.workspace.settings?.approvalRequired ?? true;
  const canApprove = ctx.role === "owner" || ctx.role === "admin";

  let status: PostStatus = "draft";
  let publishedAt: Date | null = null;
  let failureReason: string | null = null;
  if (payload.mode === "schedule") {
    status = approvalRequired && !canApprove ? "in_review" : "scheduled";
  }
  if (payload.mode === "publish") {
    status = "published";
    publishedAt = new Date();
  }

  const baseValues = {
    title,
    caption,
    hashtags: hashtagList,
    platforms,
    status,
    scheduledAt,
    publishedAt,
    mediaId,
    mediaUrl,
    mediaKind,
    campaignId,
    failureReason,
    isDemo: true,
    updatedAt: new Date(),
  };

  let postId = payload.id;

  if (postId) {
    const existing = await db
      .select({ id: posts.id, title: posts.title })
      .from(posts)
      .where(and(eq(posts.workspaceId, ctx.workspace.id), eq(posts.id, postId)))
      .limit(1);
    if (!existing[0]) return fail("This post no longer exists.");
    await db
      .update(posts)
      .set(baseValues)
      .where(and(eq(posts.workspaceId, ctx.workspace.id), eq(posts.id, postId)));
  } else {
    const [created] = await db
      .insert(posts)
      .values({ ...baseValues, workspaceId: ctx.workspace.id, createdBy: ctx.user.id })
      .returning({ id: posts.id });
    postId = created.id;
  }

  const actionLabel =
    payload.mode === "publish" ? "published" : payload.mode === "schedule" ? "scheduled" : "draft";
  await logPostEvent(
    ctx.workspace.id,
    postId,
    actionLabel,
    payload.mode === "publish"
      ? "Published in demo mode — no live platform API is connected to this workspace."
      : payload.mode === "schedule"
        ? status === "in_review"
          ? "Submitted for approval because this workspace requires review before publishing."
          : "Scheduled in demo mode. Publishing is simulated until a real integration is connected."
        : "Saved as a draft.",
    ctx.user.name,
  );

  if (payload.mode !== "draft") {
    await logActivity(
      ctx.workspace.id,
      ctx.user.name,
      payload.mode === "publish" ? "publish" : "schedule",
      payload.mode === "publish" ? "Post published (demo mode)" : "Post scheduled (demo mode)",
      `“${title}” · ${platforms.map((p) => p).join(", ")}`,
    );
    await notify(
      ctx.workspace.id,
      payload.mode === "publish" ? "publish" : "schedule",
      payload.mode === "publish" ? "Post published in demo mode" : "Post queued for publishing",
      `“${title}” — ${payload.mode === "publish" ? "published" : "scheduled"} in the VYRO sample workspace.`,
      "/queue",
    );
  }

  refresh();
  return done(
    payload.mode === "publish"
      ? "Published in demo mode. No live platform was contacted."
      : payload.mode === "schedule"
        ? status === "in_review"
          ? "Submitted for approval. An admin or owner can approve it in the publishing queue."
          : "Post scheduled. It will publish in demo mode."
        : "Draft saved.",
    postId,
  );
}

export async function deletePost(id: string): Promise<ActionResult> {
  const auth = await authorize("editor", "delete content");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db.delete(posts).where(and(eq(posts.workspaceId, ctx.workspace.id), eq(posts.id, id)));
  refresh();
  return done("Post deleted.");
}

export async function reschedulePost(id: string, isoDate: string): Promise<ActionResult> {
  const auth = await authorize("editor", "reschedule content");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return fail("That date could not be read. Try again.");

  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.workspaceId, ctx.workspace.id), eq(posts.id, id)))
    .limit(1);
  const post = rows[0];
  if (!post) return fail("This post no longer exists.");
  if (post.status === "published") return fail("Published posts can't be rescheduled. Duplicate it instead.");

  await db
    .update(posts)
    .set({ scheduledAt: date, updatedAt: new Date() })
    .where(eq(posts.id, id));
  await logPostEvent(
    ctx.workspace.id,
    id,
    "rescheduled",
    `Moved to ${new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date)}.`,
    ctx.user.name,
  );
  refresh();
  return done(`Moved “${post.title}”.`);
}

export async function duplicatePost(id: string): Promise<ActionResult> {
  const auth = await authorize("editor", "duplicate content");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.workspaceId, ctx.workspace.id), eq(posts.id, id)))
    .limit(1);
  const post = rows[0];
  if (!post) return fail("This post no longer exists.");

  const [created] = await db
    .insert(posts)
    .values({
      workspaceId: ctx.workspace.id,
      campaignId: post.campaignId,
      title: `${post.title} (copy)`,
      caption: post.caption,
      hashtags: post.hashtags,
      platforms: post.platforms,
      status: "draft",
      scheduledAt: null,
      mediaId: post.mediaId,
      mediaUrl: post.mediaUrl,
      mediaKind: post.mediaKind,
      createdBy: ctx.user.id,
      isDemo: true,
    })
    .returning({ id: posts.id });

  await logPostEvent(ctx.workspace.id, created.id, "duplicated", "Duplicated from an existing post as a draft.", ctx.user.name);
  refresh();
  return done("Post duplicated as a draft.", created.id);
}

export async function retryPublish(id: string): Promise<ActionResult> {
  const auth = await authorize("editor", "retry publishing");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.workspaceId, ctx.workspace.id), eq(posts.id, id)))
    .limit(1);
  const post = rows[0];
  if (!post) return fail("This post no longer exists.");

  await db
    .update(posts)
    .set({
      status: "published",
      publishedAt: new Date(),
      failureReason: null,
      metrics: { reach: 0, impressions: 0, engagement: 0, clicks: 0 },
      updatedAt: new Date(),
    })
    .where(eq(posts.id, id));

  await logPostEvent(
    ctx.workspace.id,
    id,
    "published",
    "Retried in demo publishing mode. No live platform API was contacted.",
    ctx.user.name,
  );
  await logActivity(ctx.workspace.id, ctx.user.name, "publish", "Post published (demo mode)", post.title);
  await notify(ctx.workspace.id, "publish", "Retry succeeded in demo mode", `“${post.title}” is now marked as published.`, "/queue");
  refresh();
  return done("Retry completed in demo mode — no live platform was contacted.");
}

export async function setPostStatus(id: string, status: PostStatus): Promise<ActionResult> {
  const minimum: MemberRole = status === "approved" ? "admin" : "editor";
  const auth = await authorize(minimum, status === "approved" ? "approve content" : "update content status");
  if (auth.error) return auth.error;
  const { ctx } = auth;

  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.workspaceId, ctx.workspace.id), eq(posts.id, id)))
    .limit(1);
  const post = rows[0];
  if (!post) return fail("This post no longer exists.");

  const approved = status === "approved" || status === "scheduled";
  await db
    .update(posts)
    .set({
      status,
      reviewedBy: approved ? ctx.user.id : null,
      publishedAt: status === "published" ? new Date() : post.publishedAt,
      updatedAt: new Date(),
    })
    .where(eq(posts.id, id));

  await logPostEvent(
    ctx.workspace.id,
    id,
    status,
    `Status changed to ${status.replace("_", " ")} by ${ctx.user.name}.`,
    ctx.user.name,
  );

  if (status === "approved") {
    await notify(ctx.workspace.id, "team", "Content approved", `“${post.title}” was approved by ${ctx.user.name}.`, "/queue");
  }

  refresh();
  return done(
    status === "approved"
      ? "Approved. The owner can now schedule it."
      : status === "in_review"
        ? "Moved back to review."
        : "Status updated.",
  );
}

/* -------------------------------- Accounts -------------------------------- */

export async function connectAccount(platform: string): Promise<ActionResult> {
  const auth = await authorize("admin", "connect social accounts");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (!isPlatform(platform)) return fail("Unknown platform.");

  const existing = await db
    .select()
    .from(socialAccounts)
    .where(and(eq(socialAccounts.workspaceId, ctx.workspace.id), eq(socialAccounts.platform, platform)))
    .limit(1);

  if (existing[0]) {
    await db
      .update(socialAccounts)
      .set({
        status: "demo",
        isDemo: true,
        lastSyncedAt: new Date(),
        syncNote: "Reconnected in demo mode. Real OAuth credentials are not configured.",
      })
      .where(eq(socialAccounts.id, existing[0].id));
  } else {
    await db.insert(socialAccounts).values({
      workspaceId: ctx.workspace.id,
      platform,
      handle: `@vyro-${platform}`,
      displayName: "Vyro Studio",
      followers: 0,
      engagementRate: "0",
      status: "demo",
      isDemo: true,
      permissions: ["Read account insights"],
      lastSyncedAt: new Date(),
      syncNote: "Demo connection created without OAuth. Metrics are sample data.",
    });
  }

  await logActivity(ctx.workspace.id, ctx.user.name, "account", "Account connected (demo)", `${platform} · demo mode`);
  await notify(ctx.workspace.id, "account", "Demo account connected", `${platform} is connected in demo mode only.`, "/accounts");
  refresh();
  return done(`${platform} connected in demo mode — no live OAuth exchange took place.`);
}

export async function disconnectAccount(id: string): Promise<ActionResult> {
  const auth = await authorize("admin", "disconnect social accounts");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(socialAccounts)
    .set({
      status: "disconnected",
      lastSyncedAt: new Date(),
      syncNote: "Disconnected. Reconnect in demo mode to restore sample insights.",
    })
    .where(and(eq(socialAccounts.workspaceId, ctx.workspace.id), eq(socialAccounts.id, id)));
  await logActivity(ctx.workspace.id, ctx.user.name, "account", "Account disconnected", "Demo connection updated.");
  refresh();
  return done("Account disconnected.");
}

export async function syncAccount(id: string): Promise<ActionResult> {
  const auth = await authorize("editor", "sync account insights");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  const rows = await db
    .select()
    .from(socialAccounts)
    .where(and(eq(socialAccounts.workspaceId, ctx.workspace.id), eq(socialAccounts.id, id)))
    .limit(1);
  if (!rows[0]) return fail("Account not found.");
  if (rows[0].status === "disconnected") return fail("Reconnect this account before syncing.");

  await db.update(socialAccounts).set({ lastSyncedAt: new Date() }).where(eq(socialAccounts.id, id));
  refresh();
  return done("Demo sync complete. Sample metrics refreshed.");
}

/* ---------------------------------- Media --------------------------------- */

export async function uploadMedia(formData: FormData): Promise<ActionResult & { url?: string }> {
  const auth = await authorize("editor", "upload media");
  if (auth.error) return auth.error;
  const { ctx } = auth;

  const file = formData.get("file");
  const folderId = formData.get("folderId");
  const tagsRaw = String(formData.get("tags") ?? "");
  if (!(file instanceof File) || file.size === 0) return fail("Choose a file to upload.");
  if (file.size > 6 * 1024 * 1024) return fail("Files must be 6 MB or smaller in this demo workspace.");
  if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
    return fail("Only image and video files can be uploaded.");
  }

  let validFolder: string | null = null;
  if (typeof folderId === "string" && folderId) {
    const folder = await db
      .select({ id: mediaFolders.id })
      .from(mediaFolders)
      .where(and(eq(mediaFolders.workspaceId, ctx.workspace.id), eq(mediaFolders.id, folderId)))
      .limit(1);
    validFolder = folder[0]?.id ?? null;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const kind = file.type.startsWith("video/") ? "video" : "image";
  const [created] = await db
    .insert(mediaAssets)
    .values({
      workspaceId: ctx.workspace.id,
      folderId: validFolder,
      name: file.name || `upload-${Date.now()}.${kind === "video" ? "mp4" : "jpg"}`,
      kind,
      mimeType: file.type,
      sizeBytes: file.size,
      data: buffer.toString("base64"),
      tags: tagsRaw
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 8),
      credit: `Uploaded by ${ctx.user.name}`,
    })
    .returning({ id: mediaAssets.id });

  refresh();
  return {
    ...done("Media uploaded and stored in the workspace library.", created.id),
    url: `/api/media/${created.id}`,
  };
}

export async function renameMedia(id: string, name: string): Promise<ActionResult> {
  const auth = await authorize("editor", "rename media");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (name.trim().length < 2) return fail("File names need at least 2 characters.");
  await db
    .update(mediaAssets)
    .set({ name: name.trim() })
    .where(and(eq(mediaAssets.workspaceId, ctx.workspace.id), eq(mediaAssets.id, id)));
  refresh();
  return done("Asset renamed.");
}

export async function moveMedia(id: string, folderId: string | null): Promise<ActionResult> {
  const auth = await authorize("editor", "organise media");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(mediaAssets)
    .set({ folderId: folderId || null })
    .where(and(eq(mediaAssets.workspaceId, ctx.workspace.id), eq(mediaAssets.id, id)));
  refresh();
  return done("Asset moved.");
}

export async function deleteMedia(id: string): Promise<ActionResult> {
  const auth = await authorize("editor", "delete media");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db.delete(mediaAssets).where(and(eq(mediaAssets.workspaceId, ctx.workspace.id), eq(mediaAssets.id, id)));
  refresh();
  return done("Asset deleted.");
}

export async function createFolder(name: string): Promise<ActionResult> {
  const auth = await authorize("editor", "create folders");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (name.trim().length < 2) return fail("Folder names need at least 2 characters.");
  const [created] = await db
    .insert(mediaFolders)
    .values({ workspaceId: ctx.workspace.id, name: name.trim() })
    .returning({ id: mediaFolders.id });
  refresh();
  return done("Folder created.", created.id);
}

/* -------------------------------- Campaigns ------------------------------- */

type CampaignInput = {
  id?: string;
  title: string;
  description: string;
  objective: string;
  budget: string;
  startDate: string;
  endDate: string;
  status: CampaignStatus;
  platforms: string[];
  color: string;
};

export async function saveCampaign(input: CampaignInput): Promise<ActionResult> {
  const auth = await authorize("editor", "manage campaigns");
  if (auth.error) return auth.error;
  const { ctx } = auth;

  if (input.title.trim().length < 3) return fail("Campaign titles need at least 3 characters.");
  if (!input.startDate || !input.endDate) return fail("Choose a start and end date for the campaign.");
  if (new Date(input.endDate) < new Date(input.startDate)) return fail("The end date must be after the start date.");
  const budget = Number(input.budget);
  if (Number.isNaN(budget) || budget < 0) return fail("Budget must be a positive number.");

  const values = {
    title: input.title.trim(),
    description: input.description.trim(),
    objective: input.objective,
    budget: String(budget),
    startDate: input.startDate,
    endDate: input.endDate,
    status: input.status,
    platforms: input.platforms.filter(isPlatform),
    color: input.color || "#635BDB",
  };

  if (input.id) {
    await db
      .update(campaigns)
      .set(values)
      .where(and(eq(campaigns.workspaceId, ctx.workspace.id), eq(campaigns.id, input.id)));
    await logActivity(ctx.workspace.id, ctx.user.name, "campaign", "Campaign updated", values.title);
    refresh();
    return done("Campaign updated.", input.id);
  }

  const [created] = await db
    .insert(campaigns)
    .values({ ...values, workspaceId: ctx.workspace.id })
    .returning({ id: campaigns.id });
  await logActivity(ctx.workspace.id, ctx.user.name, "campaign", "Campaign created", values.title);
  refresh();
  return done("Campaign created.", created.id);
}

export async function setCampaignStatus(id: string, status: CampaignStatus): Promise<ActionResult> {
  const auth = await authorize("editor", "update campaigns");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(campaigns)
    .set({ status })
    .where(and(eq(campaigns.workspaceId, ctx.workspace.id), eq(campaigns.id, id)));
  await logActivity(ctx.workspace.id, ctx.user.name, "campaign", `Campaign ${status}`, id);
  refresh();
  return done(`Campaign marked as ${status}.`);
}

export async function deleteCampaign(id: string): Promise<ActionResult> {
  const auth = await authorize("admin", "delete campaigns");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db.delete(campaigns).where(and(eq(campaigns.workspaceId, ctx.workspace.id), eq(campaigns.id, id)));
  refresh();
  return done("Campaign deleted. Linked posts are now unassigned.");
}

/* ---------------------------------- Inbox --------------------------------- */

export async function replyToConversation(conversationId: string, body: string): Promise<ActionResult> {
  const auth = await authorize("editor", "reply to inbox conversations");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (body.trim().length < 2) return fail("Write a reply before sending.");

  const rows = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.workspaceId, ctx.workspace.id), eq(conversations.id, conversationId)))
    .limit(1);
  const thread = rows[0];
  if (!thread) return fail("Conversation not found.");

  await db.insert(messages).values({
    workspaceId: ctx.workspace.id,
    conversationId,
    authorType: "team",
    authorName: ctx.user.name,
    body: body.trim(),
  });
  await db
    .update(conversations)
    .set({ preview: body.trim().slice(0, 120), unread: false, lastMessageAt: new Date() })
    .where(eq(conversations.id, conversationId));
  refresh();
  return done("Reply saved to the conversation in demo mode — no message was sent to the platform.");
}

export async function markConversation(conversationId: string, patch: { unread?: boolean; archived?: boolean }): Promise<ActionResult> {
  const auth = await authorize("editor", "manage inbox conversations");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(conversations)
    .set(patch)
    .where(and(eq(conversations.workspaceId, ctx.workspace.id), eq(conversations.id, conversationId)));
  refresh();
  return done("Conversation updated.");
}

export async function markAllConversationsRead(): Promise<ActionResult> {
  const auth = await authorize("editor", "manage inbox conversations");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(conversations)
    .set({ unread: false })
    .where(eq(conversations.workspaceId, ctx.workspace.id));
  refresh();
  return done("All conversations marked as read.");
}

/* ------------------------------- Notifications ---------------------------- */

export async function markNotificationRead(id: string, read = true): Promise<ActionResult> {
  const auth = await authorize("viewer", "update notifications");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(notifications)
    .set({ read })
    .where(and(eq(notifications.workspaceId, ctx.workspace.id), eq(notifications.id, id)));
  refresh();
  return done(read ? "Marked as read." : "Marked as unread.");
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const auth = await authorize("viewer", "update notifications");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db.update(notifications).set({ read: true }).where(eq(notifications.workspaceId, ctx.workspace.id));
  refresh();
  return done("All notifications marked as read.");
}

/* -------------------------------- Workspace ------------------------------- */

export async function saveProfile(input: { name: string; email: string; jobTitle: string; avatarColor: string }): Promise<ActionResult> {
  const auth = await authorize("viewer", "edit your profile");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (input.name.trim().length < 2) return fail("Add your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return fail("Enter a valid email address.");
  const initials = input.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  await db
    .update(users)
    .set({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      jobTitle: input.jobTitle.trim() || "Team member",
      avatarColor: input.avatarColor,
      initials: initials || "VY",
    })
    .where(eq(users.id, ctx.user.id));
  refresh();
  return done("Profile updated.");
}

export async function saveNotificationPrefs(patch: Record<string, boolean>): Promise<ActionResult> {
  const auth = await authorize("viewer", "update notification preferences");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(users)
    .set({ settings: { ...ctx.user.settings, ...patch } })
    .where(eq(users.id, ctx.user.id));
  refresh();
  return done("Notification preferences saved.");
}

export async function saveAppearance(input: { theme: "light" | "dim"; density: "comfortable" | "compact" }): Promise<ActionResult> {
  const auth = await authorize("viewer", "update appearance");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(users)
    .set({ settings: { ...ctx.user.settings, ...input } })
    .where(eq(users.id, ctx.user.id));
  refresh();
  return done("Appearance preferences saved.");
}

export async function saveWorkspace(input: {
  name: string;
  timezone: string;
  weekStart: "monday" | "sunday";
  approvalRequired: boolean;
  brandColor: string;
}): Promise<ActionResult> {
  const auth = await authorize("admin", "update workspace settings");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (input.name.trim().length < 2) return fail("Workspace name is too short.");
  await db
    .update(workspaces)
    .set({
      name: input.name.trim(),
      settings: {
        ...ctx.workspace.settings,
        timezone: input.timezone,
        weekStart: input.weekStart,
        approvalRequired: input.approvalRequired,
        brandColor: input.brandColor || "#635BDB",
      },
    })
    .where(eq(workspaces.id, ctx.workspace.id));
  refresh();
  return done("Workspace settings saved.");
}

/* ---------------------------------- Team ---------------------------------- */

export async function inviteMember(input: { name: string; email: string; role: MemberRole }): Promise<ActionResult> {
  // The original invitation flow provisioned publicly-known `vyro-demo` passwords.
  // Do not use that flow in a publicly accessible multi-user deployment.
  if (process.env.VYRO_PUBLIC_PREVIEW !== "1") {
    return fail("Team invitations are not available in this beta. Secure invite emails and password setup are required.");
  }
  const auth = await authorize("admin", "invite team members");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (input.name.trim().length < 2) return fail("Add the person's name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return fail("Enter a valid email address.");

  const existing = await db.select().from(users).where(eq(users.email, input.email.trim().toLowerCase())).limit(1);
  let userId = existing[0]?.id;
  if (!userId) {
    const initials = input.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
    const [created] = await db
      .insert(users)
      .values({
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        passwordHash: hashPassword("vyro-demo"),
        initials: initials || "VY",
        avatarColor: "#8B5CF6",
        jobTitle: "Invited teammate",
      })
      .returning({ id: users.id });
    userId = created.id;
  }

  await db
    .insert(members)
    .values({ workspaceId: ctx.workspace.id, userId, role: input.role, status: "invited" })
    .onConflictDoUpdate({
      target: [members.workspaceId, members.userId],
      set: { role: input.role, status: "invited" },
    });

  await logActivity(ctx.workspace.id, ctx.user.name, "team", "Team member invited", `${input.name} · ${input.role}`);
  await notify(ctx.workspace.id, "team", "Invite sent", `${input.name} was invited as ${input.role} in demo mode.`, "/settings?tab=team");
  refresh();
  return done(`${input.name} invited as ${input.role}. Demo password is "vyro-demo".`);
}

export async function updateMemberRole(memberId: string, role: MemberRole): Promise<ActionResult> {
  const auth = await authorize("owner", "change member roles");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  const rows = await db
    .select()
    .from(members)
    .where(and(eq(members.workspaceId, ctx.workspace.id), eq(members.id, memberId)))
    .limit(1);
  if (!rows[0]) return fail("Member not found.");
  if (rows[0].userId === ctx.user.id && role !== "owner") return fail("Owners can't downgrade their own access.");
  await db.update(members).set({ role, status: "active" }).where(eq(members.id, memberId));
  refresh();
  return done("Role updated.");
}

export async function removeMember(memberId: string): Promise<ActionResult> {
  const auth = await authorize("owner", "remove team members");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  const rows = await db
    .select()
    .from(members)
    .where(and(eq(members.workspaceId, ctx.workspace.id), eq(members.id, memberId)))
    .limit(1);
  if (!rows[0]) return fail("Member not found.");
  if (rows[0].userId === ctx.user.id) return fail("You can't remove yourself from the workspace.");
  await db.delete(members).where(eq(members.id, memberId));
  refresh();
  return done("Member removed from the workspace.");
}

export async function createTask(input: { title: string; assigneeId: string; dueDate: string }): Promise<ActionResult> {
  const auth = await authorize("editor", "assign content tasks");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (input.title.trim().length < 3) return fail("Give the task a clear title.");
  await db.insert(tasks).values({
    workspaceId: ctx.workspace.id,
    title: input.title.trim(),
    assigneeId: input.assigneeId || null,
    dueDate: input.dueDate || null,
    status: "todo",
  });
  refresh();
  return done("Task assigned.");
}

export async function setTaskStatus(id: string, status: "todo" | "doing" | "done"): Promise<ActionResult> {
  const auth = await authorize("editor", "update tasks");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db
    .update(tasks)
    .set({ status })
    .where(and(eq(tasks.workspaceId, ctx.workspace.id), eq(tasks.id, id)));
  refresh();
  return done("Task updated.");
}

/* --------------------------------- Reports -------------------------------- */

export async function generateReport(input: {
  name: string;
  from: string;
  to: string;
  platforms: string[];
  metrics: string[];
}): Promise<ActionResult> {
  const auth = await authorize("viewer", "generate reports");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  if (!input.from || !input.to) return fail("Choose a reporting period.");
  if (new Date(input.to) < new Date(input.from)) return fail("The end date must be after the start date.");
  if (!input.metrics.length) return fail("Select at least one metric.");

  const rows = await db.select().from(analyticsDaily).where(eq(analyticsDaily.workspaceId, ctx.workspace.id));
  const filtered = rows.filter(
    (row) =>
      row.day >= input.from &&
      row.day <= input.to &&
      (!input.platforms.length || input.platforms.includes(row.platform)),
  );
  if (!filtered.length) return fail("No analytics are stored for that period and selection.");

  const totals = filtered.reduce(
    (acc, row) => ({
      reach: acc.reach + row.reach,
      impressions: acc.impressions + row.impressions,
      engagement: acc.engagement + row.engagement,
      clicks: acc.clicks + row.linkClicks,
      followers: acc.followers + row.newFollowers,
    }),
    { reach: 0, impressions: 0, engagement: 0, clicks: 0, followers: 0 },
  );

  const grouped = new Map<string, { label: string; reach: number; engagement: number; followers: number; clicks: number }>();
  for (const row of filtered) {
    const key = row.platform;
    const current = grouped.get(key) ?? { label: key, reach: 0, engagement: 0, followers: 0, clicks: 0 };
    current.reach += row.reach;
    current.engagement += row.engagement;
    current.followers += row.newFollowers;
    current.clicks += row.linkClicks;
    grouped.set(key, current);
  }

  const [created] = await db
    .insert(reports)
    .values({
      workspaceId: ctx.workspace.id,
      name: input.name.trim() || "Social performance report",
      periodStart: input.from,
      periodEnd: input.to,
      platforms: input.platforms.filter(isPlatform),
      metrics: input.metrics,
      createdByName: ctx.user.name,
      snapshot: {
        totals,
        rows: [...grouped.values()].map((row) => ({
          ...row,
          label: row.label.charAt(0).toUpperCase() + row.label.slice(1),
        })),
        notes: "Generated from stored VYRO sample analytics. Demo connections are not backed by live platform APIs.",
      },
    })
    .returning({ id: reports.id });

  refresh();
  return done("Report generated from stored analytics.", created.id);
}

export async function deleteReport(id: string): Promise<ActionResult> {
  const auth = await authorize("viewer", "delete reports");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db.delete(reports).where(and(eq(reports.workspaceId, ctx.workspace.id), eq(reports.id, id)));
  refresh();
  return done("Report deleted.");
}

export async function updateWorkspacePlan(plan: string): Promise<ActionResult> {
  const auth = await authorize("owner", "change the subscription plan");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  const plans = ["Starter", "Studio", "Growth"];
  if (!plans.includes(plan)) return fail("Unknown plan.");
  await db.update(workspaces).set({ plan }).where(eq(workspaces.id, ctx.workspace.id));
  await notify(ctx.workspace.id, "team", "Subscription plan updated", `Workspace plan changed to ${plan} (demo billing).`, "/settings?tab=billing");
  refresh();
  return done(`Plan changed to ${plan}. Billing is simulated in this demo workspace.`);
}

export async function changePassword(currentPassword: string, nextPassword: string): Promise<ActionResult> {
  const auth = await authorize("viewer", "change your password");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  const rows = await db.select().from(users).where(eq(users.id, ctx.user.id)).limit(1);
  const user = rows[0];
  if (!user) return fail("Account not found.");
  if (!verifyPassword(currentPassword, user.passwordHash)) return fail("Your current password doesn't match.");
  if (nextPassword.length < 12 || nextPassword.length > 128) return fail("New passwords need 12 to 128 characters.");
  await db.update(users).set({ passwordHash: hashPassword(nextPassword) }).where(eq(users.id, ctx.user.id));
  return done("Password updated. Use the new password next time you sign in.");
}

export async function signOutEverywhere(): Promise<ActionResult> {
  const auth = await authorize("viewer", "manage your sessions");
  if (auth.error) return auth.error;
  const { ctx } = auth;
  await db.delete(sessions).where(eq(sessions.userId, ctx.user.id));
  return done("All sessions revoked. Sign in again to continue.");
}

export async function today() {
  return toISODate(new Date());
}
