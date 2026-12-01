"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  GripVertical,
  Clock,
  Rows3,
} from "lucide-react";
import type { Platform } from "@/db/schema";
import { PLATFORM_META, POST_STATUS_META } from "@/lib/constants";
import { deletePost, duplicatePost, reschedulePost } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Badge, DemoBadge, EmptyState, PlatformIcon, StatusBadge } from "@/components/ui";
import { addDays, cn, formatDate, formatTime, startOfDay, toISODate } from "@/lib/utils";
import type { ClientPost } from "@/lib/serialize";

type CampaignOption = { id: string; title: string; color: string };
type AccountOption = { platform: Platform; handle: string };

const VIEWS = [
  { key: "month", label: "Month" },
  { key: "week", label: "Week" },
  { key: "day", label: "Day" },
  { key: "list", label: "List" },
] as const;

const STATUS_DOT: Record<string, string> = {
  draft: "bg-slate-400",
  in_review: "bg-amber-400",
  approved: "bg-emerald-400",
  scheduled: "bg-[#635bdb]",
  published: "bg-emerald-500",
  failed: "bg-rose-500",
};

export function PlannerBoard({
  role,
  posts,
  campaigns,
  accounts,
  weekStartsMonday,
}: {
  role: string;
  posts: ClientPost[];
  campaigns: CampaignOption[];
  accounts: AccountOption[];
  weekStartsMonday: boolean;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [pending, startTransition] = useTransition();
  const [view, setView] = useState<(typeof VIEWS)[number]["key"]>("month");
  const [anchor, setAnchor] = useState(() => startOfDay());
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [campaignId, setCampaignId] = useState("all");
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<ClientPost | null>(null);
  const canEdit = role !== "viewer";

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (platform !== "all" && !post.platforms.includes(platform)) return false;
      if (campaignId !== "all" && post.campaignId !== campaignId) return false;
      if (term && !`${post.title} ${post.caption}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [posts, platform, campaignId, search]);

  const byDate = useMemo(() => {
    const map = new Map<string, ClientPost[]>();
    for (const post of filtered) {
      const stamp = post.scheduledAt ?? post.publishedAt;
      if (!stamp) continue;
      const key = toISODate(new Date(stamp));
      map.set(key, [...(map.get(key) ?? []), post]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? ""));
    }
    return map;
  }, [filtered]);

  const move = (postId: string, date: Date) => {
    if (!canEdit) {
      push({ title: "Read-only role", description: "Viewers can't reschedule content.", variant: "error" });
      return;
    }
    const post = posts.find((item) => item.id === postId);
    if (!post) return;
    const previous = post.scheduledAt ? new Date(post.scheduledAt) : new Date();
    const next = new Date(date);
    next.setHours(previous.getHours(), previous.getMinutes(), 0, 0);
    startTransition(async () => {
      const result = await reschedulePost(postId, next.toISOString());
      push({
        title: result.ok ? "Post rescheduled" : "Could not reschedule",
        description: result.message ?? result.error,
        variant: result.ok ? "success" : "error",
      });
      if (result.ok) router.refresh();
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      const result = await deletePost(id);
      push({ title: result.ok ? "Post deleted" : "Delete blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) {
        setDetail(null);
        router.refresh();
      }
    });
  };

  const duplicate = (id: string) => {
    startTransition(async () => {
      const result = await duplicatePost(id);
      push({ title: result.ok ? "Duplicated" : "Could not duplicate", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) router.refresh();
    });
  };

  const monthStart = useMemo(() => {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const start = new Date(first);
    const weekday = weekStartsMonday ? (first.getDay() + 6) % 7 : first.getDay();
    start.setDate(first.getDate() - weekday);
    return start;
  }, [anchor, weekStartsMonday]);

  const monthDays = useMemo(() => Array.from({ length: 42 }, (_, index) => addDays(monthStart, index)), [monthStart]);
  const weekStart = useMemo(() => {
    const weekday = weekStartsMonday ? (anchor.getDay() + 6) % 7 : anchor.getDay();
    return addDays(anchor, -weekday);
  }, [anchor, weekStartsMonday]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)), [weekStart]);

  const title =
    view === "month"
      ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(anchor)
      : view === "week"
        ? `Week of ${formatDate(weekStart, { month: "short", day: "numeric" })}`
        : view === "day"
          ? formatDate(anchor, { weekday: "long", month: "long", day: "numeric" })
          : "All content";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <DemoBadge label="Workspace" />
            <span className="text-[11.5px] text-[var(--text-muted)]">{filtered.length} posts in view</span>
          </div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">Content planner</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Drag any scheduled post to a new day to reschedule it instantly. Click a post to open content details.
          </p>
        </div>
        <Link href="/studio" className="btn-primary">
          <Plus className="h-4 w-4" /> Create content
        </Link>
      </div>

      <div className="card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[var(--app-border)] p-0.5">
            {VIEWS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setView(option.key)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-[12px] font-medium transition",
                  view === option.key ? "bg-[var(--accent-soft)] text-[var(--accent-text)]" : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          {view !== "list" && (
            <div className="flex items-center gap-1">
              <button type="button" className="btn-secondary btn-sm !px-2" onClick={() => setAnchor(addDays(anchor, view === "month" ? -30 : view === "week" ? -7 : -1))} aria-label="Previous period">
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[130px] text-center text-[12px] font-medium">{title}</span>
              <button type="button" className="btn-secondary btn-sm !px-2" onClick={() => setAnchor(addDays(anchor, view === "month" ? 30 : view === "week" ? 7 : 1))} aria-label="Next period">
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setAnchor(startOfDay())}>
                Today
              </button>
            </div>
          )}

          <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-[220px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-faint)]" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search content…" className="input !py-1.5 !pl-8 text-[12px]" />
          </div>
          <select value={platform} onChange={(event) => setPlatform(event.target.value as Platform | "all")} className="input !w-auto !py-1.5 text-[12px]">
            <option value="all">All platforms</option>
            {accounts.map((account) => (
              <option key={account.platform} value={account.platform}>
                {PLATFORM_META[account.platform].name}
              </option>
            ))}
          </select>
          <select value={campaignId} onChange={(event) => setCampaignId(event.target.value)} className="input !w-auto !py-1.5 text-[12px]">
            <option value="all">All campaigns</option>
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.title}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-[var(--app-border)] pt-2">
          {Object.entries(POST_STATUS_META).map(([key, meta]) => (
            <span key={key} className="flex items-center gap-1 text-[10.5px] text-[var(--text-muted)]">
              <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[key])} /> {meta.label}
            </span>
          ))}
          <span className="ml-auto text-[10.5px] text-[var(--text-faint)]">Drag & drop is enabled for roles with edit access.</span>
        </div>
      </div>

      {view === "month" && (
        <div className="card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[var(--app-border)] bg-[var(--surface-soft)]">
            {(weekStartsMonday ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]).map((day) => (
              <div key={day} className="px-2 py-1.5 text-center text-[10.5px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <span className="hidden sm:inline">{day}</span>
                <span className="sm:hidden">{day[0]}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDays.map((day) => {
              const key = toISODate(day);
              const dayPosts = byDate.get(key) ?? [];
              const isCurrentMonth = day.getMonth() === anchor.getMonth();
              const isToday = key === toISODate(new Date());
              return (
                <div
                  key={key}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const id = event.dataTransfer.getData("text/post-id");
                    if (id) move(id, day);
                  }}
                  className={cn(
                    "min-h-[92px] border-b border-r border-[var(--app-border)] p-1.5 transition sm:min-h-[112px]",
                    !isCurrentMonth && "bg-[var(--surface-soft)]",
                    isToday && "bg-[var(--accent-soft)]",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className={cn("text-[10.5px] font-medium", isCurrentMonth ? "text-[var(--text-secondary)]" : "text-[var(--text-faint)]", isToday && "flex h-4 w-4 items-center justify-center rounded-full bg-[#635bdb] text-[9.5px] text-white")}>
                      {day.getDate()}
                    </span>
                    {dayPosts.length > 2 && <span className="text-[9px] text-[var(--text-faint)]">+{dayPosts.length - 2}</span>}
                  </div>
                  <div className="space-y-1">
                    {dayPosts.slice(0, 2).map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        draggable={canEdit}
                        onDragStart={(event) => event.dataTransfer.setData("text/post-id", post.id)}
                        onClick={() => setDetail(post)}
                        className="flex w-full items-center gap-1 rounded-md border border-[var(--app-border)] bg-[var(--surface)] px-1 py-1 text-left transition hover:border-[var(--accent-border)] hover:bg-[var(--surface-hover)]"
                        title={post.title}
                      >
                        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOT[post.status])} />
                        <span className="min-w-0 flex-1 truncate text-[9.5px] font-medium text-[var(--text-primary)]">{post.title}</span>
                      </button>
                    ))}
                    {dayPosts.length === 0 && <p className="hidden text-[9px] text-transparent sm:block">—</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="card overflow-x-auto">
          <div className="grid min-w-[720px] grid-cols-7">
            {weekDays.map((day) => {
              const key = toISODate(day);
              const dayPosts = byDate.get(key) ?? [];
              return (
                <div
                  key={key}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const id = event.dataTransfer.getData("text/post-id");
                    if (id) move(id, day);
                  }}
                  className={cn("min-h-[280px] border-r border-[var(--app-border)] p-2", key === toISODate(new Date()) && "bg-[var(--accent-soft)]")}
                >
                  <div className="mb-2">
                    <p className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">{new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(day)}</p>
                    <p className="text-[13px] font-semibold">{day.getDate()}</p>
                  </div>
                  <div className="space-y-1.5">
                    {dayPosts.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        draggable={canEdit}
                        onDragStart={(event) => event.dataTransfer.setData("text/post-id", post.id)}
                        onClick={() => setDetail(post)}
                        className="w-full rounded-lg border border-[var(--app-border)] p-1.5 text-left transition hover:border-[var(--accent-border)]"
                      >
                        <div className="flex items-center gap-1">
                          <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[post.status])} />
                          <span className="text-[9px] text-[var(--text-muted)]">{post.scheduledAt ? formatTime(post.scheduledAt) : ""}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-snug">{post.title}</p>
                      </button>
                    ))}
                    {dayPosts.length === 0 && <p className="rounded border border-dashed border-[var(--app-border)] p-2 text-center text-[9.5px] text-[var(--text-faint)]">Drop here</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "day" && (
        <div className="card overflow-hidden">
          <div className="border-b border-[var(--app-border)] px-4 py-2.5">
            <p className="text-[13px] font-semibold">{title}</p>
            <p className="text-[11px] text-[var(--text-muted)]">{(byDate.get(toISODate(anchor)) ?? []).length} pieces of content scheduled</p>
          </div>
          <div className="divide-y divide-[#f4f4f8]">
            {Array.from({ length: 14 }, (_, index) => index + 7).map((hour) => {
              const dayPosts = (byDate.get(toISODate(anchor)) ?? []).filter((post) => post.scheduledAt && new Date(post.scheduledAt).getHours() === hour);
              return (
                <div key={hour} className="flex gap-3 px-4 py-2">
                  <span className="w-14 shrink-0 pt-1 text-[10.5px] text-[var(--text-faint)]">{`${hour}`.padStart(2, "0")}:00</span>
                  <div className="flex-1 space-y-1.5">
                    {dayPosts.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => setDetail(post)}
                        className="flex w-full items-center gap-2 rounded-lg border border-[var(--app-border)] px-2 py-1.5 text-left transition hover:border-[var(--accent-border)]"
                      >
                        <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[post.status])} />
                        <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium">{post.title}</span>
                        <StatusBadge status={post.status} />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "list" && (
        <div className="card overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState icon={Rows3} title="No content matches these filters" description="Try clearing the platform or campaign filter." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-2">Content</th>
                    <th className="px-4 py-2">Platforms</th>
                    <th className="px-4 py-2">Campaign</th>
                    <th className="px-4 py-2">Schedule</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f4f4f8]">
                  {filtered
                    .slice()
                    .sort((a, b) => (b.scheduledAt ?? b.updatedAt).localeCompare(a.scheduledAt ?? a.updatedAt))
                    .map((post) => (
                      <tr key={post.id} className="transition hover:bg-[var(--surface-hover)]">
                        <td className="px-4 py-2">
                          <button type="button" onClick={() => setDetail(post)} className="flex items-center gap-2 text-left">
                            <span className="h-8 w-8 shrink-0 overflow-hidden rounded-md bg-[var(--surface-hover)]">
                              {post.mediaThumb ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={post.mediaThumb} alt="" className="h-full w-full object-cover" />
                              ) : null}
                            </span>
                            <span className="min-w-0">
                              <span className="block max-w-[240px] truncate text-[12px] font-medium">{post.title}</span>
                              <span className="block text-[10px] text-[var(--text-faint)]">{post.authorName ?? "—"}</span>
                            </span>
                          </button>
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex -space-x-1">
                            {post.platforms.map((item) => (
                              <span key={item} className="rounded-full border border-white">
                                <PlatformIcon platform={item} size="xs" />
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-2 text-[11.5px] text-[var(--text-secondary)]">{post.campaignTitle ?? "—"}</td>
                        <td className="px-4 py-2 text-[11.5px]">{post.scheduledAt ? formatDate(post.scheduledAt, { month: "short", day: "numeric" }) + " · " + formatTime(post.scheduledAt) : "Unscheduled"}</td>
                        <td className="px-4 py-2"><StatusBadge status={post.status} /></td>
                        <td className="px-4 py-2 text-right">
                          <Link href={`/studio?post=${post.id}`} className="text-[11px] font-medium text-[var(--accent-text)] hover:underline">
                            Edit
                          </Link>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Close details" onClick={() => setDetail(null)} className="absolute inset-0 bg-[#20212b]/45" />
          <div className="relative z-10 max-h-[88vh] w-full max-w-[520px] overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[var(--app-border)] p-4">
              <div className="flex items-start gap-2.5">
                <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--surface-hover)]">
                  {detail.mediaThumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={detail.mediaThumb} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </span>
                <div>
                  <h2 className="text-[14px] font-semibold">{detail.title}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={detail.status} />
                    {detail.platforms.map((item) => (
                      <PlatformIcon key={item} platform={item} size="xs" />
                    ))}
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="btn-ghost btn-sm" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-[12px] leading-relaxed text-[var(--text-primary)]">
                <p className="line-clamp-6 whitespace-pre-line">{detail.caption || "No caption yet."}</p>
                <p className="mt-2 text-[11px] text-[var(--accent-text)]">{detail.hashtags.join(" ")}</p>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-[11.5px]">
                <div className="rounded-lg border border-[var(--app-border)] p-2">
                  <dt className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">Scheduled</dt>
                  <dd className="mt-0.5 font-medium">
                    {detail.scheduledAt ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(detail.scheduledAt)) : "Not scheduled"}
                  </dd>
                </div>
                <div className="rounded-lg border border-[var(--app-border)] p-2">
                  <dt className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">Campaign</dt>
                  <dd className="mt-0.5 font-medium">{detail.campaignTitle ?? "None"}</dd>
                </div>
                <div className="rounded-lg border border-[var(--app-border)] p-2">
                  <dt className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">Author</dt>
                  <dd className="mt-0.5 font-medium">{detail.authorName ?? "—"}</dd>
                </div>
                <div className="rounded-lg border border-[var(--app-border)] p-2">
                  <dt className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">Metrics</dt>
                  <dd className="mt-0.5 font-medium">{detail.metrics ? `${detail.metrics.reach.toLocaleString()} reach` : "Not published"}</dd>
                </div>
              </dl>
              {detail.failureReason && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11.5px] text-rose-700">{detail.failureReason}</p>
              )}
              {canEdit && (
                <div>
                  <label className="label" htmlFor="reschedule">
                    Reschedule
                  </label>
                  <input
                    id="reschedule"
                    type="datetime-local"
                    defaultValue={detail.scheduledAt ? detail.scheduledAt.slice(0, 16) : ""}
                    className="input"
                    onChange={(event) => {
                      const value = event.target.value;
                      if (!value) return;
                      setDetail({ ...detail, scheduledAt: new Date(value).toISOString() });
                    }}
                  />
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--app-border)] p-3">
              <Link href={`/studio?post=${detail.id}`} className="btn-secondary btn-sm">
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Link>
              {canEdit && (
                <>
                  <button type="button" disabled={pending} onClick={() => duplicate(detail.id)} className="btn-secondary btn-sm">
                    <Copy className="h-3.5 w-3.5" /> Duplicate
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      if (!detail.scheduledAt) return;
                      startTransition(async () => {
                        const result = await reschedulePost(detail.id, detail.scheduledAt as string);
                        push({ title: result.ok ? "Schedule updated" : "Update blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
                        if (result.ok) router.refresh();
                      });
                    }}
                    className="btn-primary btn-sm"
                  >
                    <Clock className="h-3.5 w-3.5" /> Save time
                  </button>
                  <button type="button" disabled={pending} onClick={() => remove(detail.id)} className="btn-danger btn-sm ml-auto">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </>
              )}
              {!canEdit && <Badge tone="warning">Read-only role</Badge>}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
        <CalendarDays className="h-3.5 w-3.5" />
        <span>Calendar shows scheduled, approved, in-review, published and failed content.</span>
        <GripVertical className="ml-auto h-3.5 w-3.5" />
        <span>Drag a post chip between days to change its publishing date.</span>
      </div>
    </div>
  );
}
