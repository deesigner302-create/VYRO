import type { MemberRole, Platform, PostStatus } from "@/db/schema";

export const BRAND = {
  name: "VYRO",
  tagline: "Social media, orchestrated.",
  color: "#635BDB",
  accent: "#A99BFF",
};

export const PLATFORM_META: Record<
  Platform,
  { name: string; short: string; color: string; tint: string; handleLabel: string }
> = {
  instagram: { name: "Instagram", short: "IG", color: "#C13584", tint: "#FDF0F7", handleLabel: "Profile" },
  facebook: { name: "Facebook", short: "FB", color: "#1877F2", tint: "#EFF5FE", handleLabel: "Page" },
  tiktok: { name: "TikTok", short: "TT", color: "#111827", tint: "#F1F2F5", handleLabel: "Account" },
  youtube: { name: "YouTube", short: "YT", color: "#E0483C", tint: "#FDF1F0", handleLabel: "Channel" },
  linkedin: { name: "LinkedIn", short: "LI", color: "#0A66C2", tint: "#EDF5FC", handleLabel: "Company page" },
};

export const PLATFORMS = Object.keys(PLATFORM_META) as Platform[];

export const ROLES: { value: MemberRole; label: string; description: string }[] = [
  { value: "owner", label: "Owner", description: "Full access including billing and workspace deletion." },
  { value: "admin", label: "Admin", description: "Manage team, integrations, settings and all content." },
  { value: "editor", label: "Editor", description: "Create and edit content, campaigns and media." },
  { value: "viewer", label: "Viewer", description: "Read-only access to dashboards and reports." },
];

export const ROLE_RANK: Record<MemberRole, number> = { viewer: 1, editor: 2, admin: 3, owner: 4 };

export const POST_STATUS_META: Record<
  PostStatus,
  { label: string; className: string; dot: string }
> = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-600 border-slate-200", dot: "bg-slate-400" },
  in_review: {
    label: "In review",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-400",
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-400",
  },
  scheduled: {
    label: "Scheduled",
    className: "bg-violet-50 text-violet-700 border-violet-200",
    dot: "bg-violet-500",
  },
  published: {
    label: "Published",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  failed: { label: "Failed", className: "bg-rose-50 text-rose-700 border-rose-200", dot: "bg-rose-500" },
};

export const CAMPAIGN_STATUS_META: Record<string, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-600 border-slate-200" },
  active: { label: "Active", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  paused: { label: "Paused", className: "bg-amber-50 text-amber-700 border-amber-200" },
  completed: { label: "Completed", className: "bg-violet-50 text-violet-700 border-violet-200" },
  archived: { label: "Archived", className: "bg-slate-100 text-slate-500 border-slate-200" },
};

export const NAV_SECTIONS: {
  label: string;
  items: { href: string; label: string; icon: string }[];
}[] = [
  {
    label: "Workspace",
    items: [
      { href: "/overview", label: "Overview", icon: "layout-dashboard" },
      { href: "/analytics", label: "Analytics", icon: "chart-line" },
      { href: "/accounts", label: "Social Accounts", icon: "share-2" },
      { href: "/planner", label: "Content Planner", icon: "calendar" },
      { href: "/queue", label: "Publishing Queue", icon: "send" },
      { href: "/library", label: "Content Library", icon: "images" },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/campaigns", label: "Campaigns", icon: "target" },
      { href: "/inbox", label: "Inbox", icon: "inbox" },
      { href: "/audience", label: "Audience", icon: "users" },
      { href: "/reports", label: "Reports", icon: "file-text" },
    ],
  },
  {
    label: "Preferences",
    items: [
      { href: "/integrations", label: "Integrations", icon: "plug" },
      { href: "/settings", label: "Settings", icon: "settings" },
      { href: "/help", label: "Help & Support", icon: "life-buoy" },
    ],
  },
];

export const RANGE_OPTIONS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "custom", label: "Custom range" },
];

export const DEFAULT_PERMISSIONS = [
  "Read account insights",
  "Manage content",
  "Publish to profile",
  "Read comments and messages",
  "Reply to comments",
];
