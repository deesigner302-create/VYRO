"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Play,
  RefreshCw,
  Search,
  Send,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import type { Platform, PostStatus } from "@/db/schema";
import { PLATFORM_META, POST_STATUS_META } from "@/lib/constants";
import { deletePost, duplicatePost, reschedulePost, retryPublish, setPostStatus } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Badge, Card, DemoBadge, EmptyState, PlatformIcon, StatusBadge } from "@/components/ui";
import { cn, formatDate, formatNumber, formatTime, relativeTime } from "@/lib/utils";
import type { ClientEvent, ClientPost } from "@/lib/serialize";

const TABS: { key: string; label: string; statuses: PostStatus[] }[] = [
  { key: "all", label: "All content", statuses: [] },
  { key: "in_review", label: "In review", statuses: ["in_review"] },
  { key: "scheduled", label: "Scheduled", statuses: ["scheduled", "approved"] },
  { key: "draft", label: "Drafts", statuses: ["draft"] },
  { key: "published", label: "Published", statuses: ["published"] },
  { key: "failed", label: "Failed", statuses: ["failed"] },
];

export function QueueBoard({
  role,
  posts,
  events,
  accounts,
  initialStatus,
}: {
  role: string;
  posts: ClientPost[];
  events: ClientEvent[];
  accounts: { platform: Platform; handle: string }[];
  initialStatus: string;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [tab, setTab] = useState(TABS.some((item) => item.key === initialStatus) ? initialStatus : "all");
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [detail, setDetail] = useState<ClientPost | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<ClientPost | null>(null);
  const [newTime, setNewTime] = useState("");
  const [pending, startTransition] = useTransition();
  const canEdit = role !== "viewer";
  const canApprove = role === "owner" || role === "admin";

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of TABS) {
      map[item.key] = item.statuses.length ? posts.filter((post) => item.statuses.includes(post.status)).length : posts.length;
    }
    return map;
  }, [posts]);

  const filtered = useMemo(() => {
    const active = TABS.find((item) => item.key === tab);
    const term = search.trim().toLowerCase();
    return posts
      .filter((post) => (active?.statuses.length ? active.statuses.includes(post.status) : true))
      .filter((post) => (platform === "all" ? true : post.platforms.includes(platform)))
      .filter((post) => (term ? `${post.title} ${post.caption}`.toLowerCase().includes(term) : true))
      .sort((a, b) => (b.scheduledAt ?? b.updatedAt).localeCompare(a.scheduledAt ?? a.updatedAt));
  }, [posts, tab, platform, search]);

  const run = (task: () => Promise<{ ok: boolean; error?: string; message?: string }>, closeOnSuccess = false) => {
    if (!canEdit) {
      push({ title: "Read-only role", description: "Viewers can't modify the publishing queue.", variant: "error" });
      return;
    }
    startTransition(async () => {
      const result = await task();
      push({
        title: result.ok ? "Queue updated" : "Action blocked",
        description: result.message ?? result.error,
        variant: result.ok ? "success" : "error",
      });
      if (result.ok) {
        if (closeOnSuccess) {
          setDetail(null);
          setRescheduleTarget(null);
        }
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <DemoBadge label="Publishing setup" />
            <span className="text-[11.5px] text-[var(--text-muted)]">Posts in the queue stay in your workspace until a supported publishing integration is enabled.</span>
          </div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">Publishing queue</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Review, reschedule, duplicate and retry content. Every state change is stored with a timestamp in the
            publishing history.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/planner" className="btn-secondary btn-sm">
            Calendar view
          </Link>
          <Link href="/studio" className="btn-primary btn-sm">
            <Send className="h-3.5 w-3.5" /> Create content
          </Link>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "In review", value: counts.in_review ?? 0, tone: "amber" as const, icon: Clock },
          { label: "Scheduled", value: counts.scheduled ?? 0, tone: "violet" as const, icon: Send },
          { label: "Drafts", value: counts.draft ?? 0, tone: "neutral" as const, icon: FileText },
          { label: "Published", value: counts.published ?? 0, tone: "success" as const, icon: CheckCircle2 },
          { label: "Failed", value: counts.failed ?? 0, tone: "danger" as const, icon: TriangleAlert },
          { label: "Total", value: posts.length, tone: "neutral" as const, icon: RefreshCw },
        ].map((stat) => (
          <Card key={stat.label} className="flex items-center gap-2.5 p-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--app-border)] bg-[var(--surface-soft)] text-[var(--text-muted)]">
              <stat.icon className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="text-[10.5px] uppercase tracking-wide text-[var(--text-faint)]">{stat.label}</p>
              <p className="text-[16px] font-semibold leading-tight">{stat.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {(counts.failed ?? 0) > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700">
          <TriangleAlert className="h-3.5 w-3.5" />
          {counts.failed} post failed in local mode. Review the post details. External delivery is not configured.
          <button type="button" onClick={() => setTab("failed")} className="ml-auto font-semibold underline-offset-2 hover:underline">
            Open failed posts
          </button>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--app-border)] p-2.5">
          <div className="flex flex-wrap gap-0.5 rounded-lg border border-[var(--app-border)] p-0.5">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "rounded-md px-2 py-1.5 text-[11.5px] font-medium transition",
                  tab === item.key ? "bg-[var(--accent-soft)] text-[var(--accent-text)]" : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]",
                )}
              >
                {item.label}
                <span className="ml-1 text-[10px] text-[var(--text-faint)]">{counts[item.key] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="relative ml-auto min-w-[150px] flex-1 sm:max-w-[220px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-faint)]" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the queue…" className="input !py-1.5 !pl-8 text-[12px]" />
          </div>
          <select value={platform} onChange={(event) => setPlatform(event.target.value as Platform | "all")} className="input !w-auto !py-1.5 text-[12px]">
            <option value="all">All platforms</option>
            {accounts.map((account) => (
              <option key={account.platform} value={account.platform}>
                {PLATFORM_META[account.platform].name}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="Nothing in this view" description="Try a different status tab, platform filter or search term." icon={Search} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead className="table-head">
                <tr>
                  <th className="px-4 py-2">Content</th>
                  <th className="px-4 py-2">Platforms</th>
                  <th className="px-4 py-2">Schedule</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Last event</th>
                  <th className="px-4 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4f4f8]">
                {filtered.map((post) => {
                  const postEvents = events.filter((event) => event.postId === post.id);
                  return (
                    <tr key={post.id} className="transition hover:bg-[var(--surface-hover)]">
                      <td className="px-4 py-2.5">
                        <button type="button" onClick={() => setDetail(post)} className="flex items-center gap-2.5 text-left">
                          <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-[var(--app-border)] bg-[var(--surface-hover)]">
                            {post.mediaThumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={post.mediaThumb} alt="" className="h-full w-full object-cover" />
                            ) : null}
                            {post.mediaKind === "video" && (
                              <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                                <Play className="h-3 w-3" />
                              </span>
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-[260px] truncate text-[12px] font-medium">{post.title}</span>
                            <span className="block text-[10px] text-[var(--text-faint)]">
                              {post.campaignTitle ?? "No campaign"} · {post.authorName ?? "—"}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex -space-x-1">
                          {post.platforms.map((item) => (
                            <span key={item} className="rounded-full border border-white">
                              <PlatformIcon platform={item} size="xs" />
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[11.5px]">
                        {post.scheduledAt ? (
                          <>
                            <span className="block">{formatDate(post.scheduledAt, { month: "short", day: "numeric" })}</span>
                            <span className="block text-[10px] text-[var(--text-faint)]">{formatTime(post.scheduledAt)}</span>
                          </>
                        ) : (
                          <span className="text-[var(--text-faint)]">Unscheduled</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5"><StatusBadge status={post.status} /></td>
                      <td className="px-4 py-2.5 text-[10.5px] text-[var(--text-muted)]">
                        {postEvents[0] ? (
                          <>
                            <span className="block capitalize">{postEvents[0].action.replace("_", " ")}</span>
                            <span className="block text-[var(--text-faint)]">{relativeTime(postEvents[0].createdAt)}</span>
                          </>
                        ) : (
                          <span className="text-[var(--text-faint)]">No events yet</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => setDetail(post)} className="btn-ghost btn-sm !px-1.5" title="Preview">
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <Link href={`/studio?post=${post.id}`} className="btn-ghost btn-sm !px-1.5" title="Edit post">
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                          {post.status === "failed" && canEdit && (
                            <button type="button" disabled={pending} onClick={() => run(() => retryPublish(post.id))} className="btn-secondary btn-sm !px-2" title="Retry publishing in local mode">
                              {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />} Retry
                            </button>
                          )}
                          {post.status === "in_review" && canApprove && (
                            <button type="button" disabled={pending} onClick={() => run(() => setPostStatus(post.id, "approved"))} className="btn-primary btn-sm !px-2">
                              <CheckCircle2 className="h-3 w-3" /> Approve
                            </button>
                          )}
                          {post.status === "draft" && canEdit && (
                            <button type="button" disabled={pending} onClick={() => run(() => setPostStatus(post.id, "in_review"))} className="btn-secondary btn-sm !px-2">
                              Submit
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Close preview" onClick={() => setDetail(null)} className="absolute inset-0 bg-[#20212b]/45" />
          <div className="relative z-10 max-h-[88vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[var(--app-border)] p-4">
              <div>
                <p className="text-[10.5px] uppercase tracking-[0.08em] text-[var(--text-faint)]">Content preview</p>
                <h2 className="mt-0.5 text-[15px] font-semibold">{detail.title}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={detail.status} />
                  {detail.platforms.map((item) => (
                    <PlatformIcon key={item} platform={item} size="xs" />
                  ))}
                  <Badge>Workspace only</Badge>
                </div>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="btn-ghost btn-sm" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              {detail.mediaSrc && (
                <div className="overflow-hidden rounded-xl border border-[var(--app-border)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={detail.mediaThumb ?? detail.mediaSrc} alt="" className="max-h-[220px] w-full object-cover" />
                </div>
              )}
              <p className="whitespace-pre-line rounded-xl bg-[var(--surface-soft)] p-3 text-[12px] leading-relaxed text-[var(--text-primary)]">{detail.caption}</p>
              <p className="text-[11px] text-[var(--accent-text)]">{detail.hashtags.join(" ")}</p>
              {detail.metrics && (
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: "Reach", value: detail.metrics.reach },
                    { label: "Impr.", value: detail.metrics.impressions },
                    { label: "Eng.", value: detail.metrics.engagement },
                    { label: "Clicks", value: detail.metrics.clicks },
                  ].map((metric) => (
                    <div key={metric.label} className="rounded-lg border border-[var(--app-border)] p-2">
                      <p className="text-[9.5px] uppercase tracking-wide text-[var(--text-faint)]">{metric.label}</p>
                      <p className="text-[12px] font-semibold">{formatNumber(metric.value)}</p>
                    </div>
                  ))}
                </div>
              )}
              {detail.failureReason && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11.5px] text-rose-700">{detail.failureReason}</p>
              )}
              <div>
                <h3 className="text-[12px] font-semibold">Publishing history</h3>
                <ul className="mt-1.5 space-y-1.5">
                  {events
                    .filter((event) => event.postId === detail.id)
                    .slice(0, 6)
                    .map((event) => (
                      <li key={event.id} className="flex items-start gap-2 rounded-lg border border-[var(--app-border)] p-2 text-[11px]">
                        <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#a99bff]" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium capitalize">{event.action.replace("_", " ")}</span>
                          <span className="block text-[var(--text-muted)]">{event.message}</span>
                        </span>
                        <span className="shrink-0 text-[10px] text-[var(--text-faint)]">{relativeTime(event.createdAt)}</span>
                      </li>
                    ))}
                  {events.filter((event) => event.postId === detail.id).length === 0 && (
                    <li className="text-[11px] text-[var(--text-faint)]">No publishing events recorded yet.</li>
                  )}
                </ul>
              </div>
              {rescheduleTarget?.id === detail.id && (
                <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3">
                  <label className="label" htmlFor="queue-reschedule">New publish time</label>
                  <input id="queue-reschedule" type="datetime-local" value={newTime} onChange={(event) => setNewTime(event.target.value)} className="input" />
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={pending || !newTime}
                      onClick={() => run(() => reschedulePost(detail.id, new Date(newTime).toISOString()), true)}
                      className="btn-primary btn-sm"
                    >
                      Save reschedule
                    </button>
                    <button type="button" onClick={() => setRescheduleTarget(null)} className="btn-secondary btn-sm">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--app-border)] p-3">
              <Link href={`/studio?post=${detail.id}`} className="btn-secondary btn-sm">
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Link>
              {canEdit && (
                <>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => {
                      setRescheduleTarget(detail);
                      setNewTime(detail.scheduledAt ? detail.scheduledAt.slice(0, 16) : "");
                    }}
                  >
                    <Clock className="h-3.5 w-3.5" /> Reschedule
                  </button>
                  <button type="button" disabled={pending} onClick={() => run(() => duplicatePost(detail.id))} className="btn-secondary btn-sm">
                    <Copy className="h-3.5 w-3.5" /> Duplicate
                  </button>
                  {detail.status === "failed" && (
                    <button type="button" disabled={pending} onClick={() => run(() => retryPublish(detail.id), true)} className="btn-primary btn-sm">
                      <RefreshCw className="h-3.5 w-3.5" /> Retry publish
                    </button>
                  )}
                  {detail.status === "in_review" && canApprove && (
                    <button type="button" disabled={pending} onClick={() => run(() => setPostStatus(detail.id, "approved"), true)} className="btn-primary btn-sm">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  <button type="button" disabled={pending} onClick={() => run(() => deletePost(detail.id), true)} className="btn-danger btn-sm ml-auto">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
