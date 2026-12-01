"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  Target,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import type { CampaignStatus, Platform } from "@/db/schema";
import { CAMPAIGN_STATUS_META, PLATFORM_META } from "@/lib/constants";
import { deleteCampaign, saveCampaign, setCampaignStatus } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Badge, Card, DemoBadge, EmptyState, PlatformIcon, Progress, StatusBadge } from "@/components/ui";
import { AudienceBarChart } from "@/components/charts";
import { cn, formatCompact, formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import type { ClientPost } from "@/lib/serialize";

type Campaign = {
  id: string;
  title: string;
  description: string;
  objective: string;
  budget: number;
  spend: number;
  startDate: string;
  endDate: string;
  status: CampaignStatus;
  color: string;
  platforms: Platform[];
  accountIds: string[];
};

const OBJECTIVES = ["Awareness", "Engagement", "Conversion", "Community", "Retention"];

export function CampaignBoard({
  role,
  campaigns,
  posts,
  accounts,
  initialCampaignId,
}: {
  role: string;
  campaigns: Campaign[];
  posts: ClientPost[];
  accounts: { id: string; platform: Platform; handle: string }[];
  initialCampaignId: string | null;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState<CampaignStatus | "all">("all");
  const [detailId, setDetailId] = useState<string | null>(initialCampaignId);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const canEdit = role !== "viewer";
  const canDelete = role === "owner" || role === "admin";

  const [form, setForm] = useState({
    title: "",
    description: "",
    objective: "Awareness",
    budget: "5000",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    status: "draft" as CampaignStatus,
    platforms: ["instagram"] as Platform[],
    color: "#635BDB",
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: "",
      description: "",
      objective: "Awareness",
      budget: "5000",
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      status: "draft",
      platforms: ["instagram"],
      color: "#635BDB",
    });
    setFormOpen(true);
  };

  const openEdit = (campaign: Campaign) => {
    setEditing(campaign);
    setForm({
      title: campaign.title,
      description: campaign.description,
      objective: campaign.objective,
      budget: String(campaign.budget),
      startDate: campaign.startDate,
      endDate: campaign.endDate,
      status: campaign.status,
      platforms: campaign.platforms,
      color: campaign.color,
    });
    setFormOpen(true);
  };

  const stats = useMemo(() => {
    return campaigns.map((campaign) => {
      const related = posts.filter((post) => post.campaignId === campaign.id);
      const published = related.filter((post) => post.status === "published");
      const reach = published.reduce((sum, post) => sum + (post.metrics?.reach ?? 0), 0);
      const engagement = published.reduce((sum, post) => sum + (post.metrics?.engagement ?? 0), 0);
      return {
        campaign,
        posts: related,
        published: published.length,
        scheduled: related.filter((post) => post.status === "scheduled").length,
        reach,
        engagement,
        engagementRate: reach ? (engagement / reach) * 100 : 0,
      };
    });
  }, [campaigns, posts]);

  const filtered = filter === "all" ? stats : stats.filter((item) => item.campaign.status === filter);
  const detail = stats.find((item) => item.campaign.id === detailId) ?? null;

  const submit = () => {
    startTransition(async () => {
      const result = await saveCampaign({
        id: editing?.id,
        title: form.title,
        description: form.description,
        objective: form.objective,
        budget: form.budget,
        startDate: form.startDate,
        endDate: form.endDate,
        status: form.status,
        platforms: form.platforms,
        color: form.color,
      });
      push({
        title: result.ok ? (editing ? "Campaign updated" : "Campaign created") : "Could not save campaign",
        description: result.message ?? result.error,
        variant: result.ok ? "success" : "error",
      });
      if (result.ok) {
        setFormOpen(false);
        router.refresh();
      }
    });
  };

  const changeStatus = (id: string, status: CampaignStatus) => {
    startTransition(async () => {
      const result = await setCampaignStatus(id, status);
      push({ title: result.ok ? "Campaign updated" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) router.refresh();
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      const result = await deleteCampaign(id);
      push({ title: result.ok ? "Campaign deleted" : "Delete blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) {
        setDetailId(null);
        router.refresh();
      }
    });
  };

  const totals = stats.reduce(
    (acc, item) => ({
      budget: acc.budget + item.campaign.budget,
      spend: acc.spend + item.campaign.spend,
      reach: acc.reach + item.reach,
      posts: acc.posts + item.posts.length,
    }),
    { budget: 0, spend: 0, reach: 0, posts: 0 },
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <DemoBadge label="Sample campaigns" />
            <span className="text-[11.5px] text-[var(--text-muted)]">Performance derived from linked posts</span>
          </div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">Campaigns</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Group content into campaigns, track budget usage and compare performance across objectives.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate} disabled={!canEdit}>
          <Plus className="h-4 w-4" /> New campaign
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Campaigns", value: formatNumber(stats.length), hint: `${stats.filter((item) => item.campaign.status === "active").length} active` },
          { label: "Total budget", value: formatCurrency(totals.budget), hint: `${formatCurrency(totals.spend)} spent` },
          { label: "Linked posts", value: formatNumber(totals.posts), hint: "Across all campaigns" },
          { label: "Campaign reach", value: formatCompact(totals.reach), hint: "Published posts only" },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-[11.5px] font-medium text-[var(--text-muted)]">{stat.label}</p>
            <p className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{stat.value}</p>
            <p className="mt-0.5 text-[10.5px] text-[var(--text-faint)]">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => setFilter("all")} className={cn("chip", filter === "all" && "chip-active")}>All</button>
        {Object.entries(CAMPAIGN_STATUS_META).map(([key, meta]) => (
          <button key={key} type="button" onClick={() => setFilter(key as CampaignStatus)} className={cn("chip", filter === key && "chip-active")}>
            {meta.label}
            <span className="text-[10px] text-[var(--text-faint)]">{stats.filter((item) => item.campaign.status === key).length}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState icon={Target} title="No campaigns in this view" description="Create a campaign to group content and report on performance." action={<button type="button" className="btn-primary btn-sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> New campaign</button>} />
        </Card>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {filtered.map((item) => {
            const { campaign } = item;
            const meta = CAMPAIGN_STATUS_META[campaign.status];
            const budgetUsage = campaign.budget ? (campaign.spend / campaign.budget) * 100 : 0;
            return (
              <Card key={campaign.id} className="card-hover p-4">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${campaign.color}18`, color: campaign.color }}>
                    <Target className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-[13.5px] font-semibold">{campaign.title}</h2>
                      <span className={cn("badge", meta.className)}>{meta.label}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--text-muted)]">{campaign.description}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-[var(--text-muted)]">
                  <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {formatDate(campaign.startDate, { month: "short", day: "numeric" })} – {formatDate(campaign.endDate, { month: "short", day: "numeric" })}</span>
                  <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" /> {formatCurrency(campaign.spend)} / {formatCurrency(campaign.budget)}</span>
                  <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3" /> {item.engagementRate.toFixed(2)}% eng.</span>
                </div>

                <div className="mt-2">
                  <Progress value={budgetUsage} tone={budgetUsage > 90 ? "amber" : "violet"} />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {campaign.platforms.map((platform) => (
                    <PlatformIcon key={platform} platform={platform} size="xs" />
                  ))}
                  <Badge>{item.posts.length} posts</Badge>
                  <Badge tone="success">{item.published} published</Badge>
                  <Badge tone="violet">{item.scheduled} scheduled</Badge>
                  <span className="ml-auto text-[10.5px] text-[var(--text-faint)]">{formatCompact(item.reach)} reach</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--app-border)] pt-2.5">
                  <button type="button" onClick={() => setDetailId(campaign.id)} className="btn-secondary btn-sm">View details</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => openEdit(campaign)} disabled={!canEdit}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  {campaign.status === "active" ? (
                    <button type="button" className="btn-ghost btn-sm" disabled={!canEdit || pending} onClick={() => changeStatus(campaign.id, "paused")}><Pause className="h-3.5 w-3.5" /> Pause</button>
                  ) : (
                    <button type="button" className="btn-ghost btn-sm" disabled={!canEdit || pending} onClick={() => changeStatus(campaign.id, "active")}><Play className="h-3.5 w-3.5" /> Activate</button>
                  )}
                  <button type="button" className="btn-ghost btn-sm ml-auto" disabled={!canEdit || pending} onClick={() => changeStatus(campaign.id, "archived")} title="Archive campaign">
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Close campaign details" onClick={() => setDetailId(null)} className="absolute inset-0 bg-[#20212b]/45" />
          <div className="relative z-10 max-h-[88vh] w-full max-w-[640px] overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[var(--app-border)] p-4">
              <div>
                <p className="text-[10.5px] uppercase tracking-[0.08em] text-[var(--text-faint)]">{detail.campaign.objective} campaign</p>
                <h2 className="mt-0.5 text-[15px] font-semibold">{detail.campaign.title}</h2>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className={cn("badge", CAMPAIGN_STATUS_META[detail.campaign.status].className)}>{CAMPAIGN_STATUS_META[detail.campaign.status].label}</span>
                  {detail.campaign.platforms.map((platform) => <PlatformIcon key={platform} platform={platform} size="xs" />)}
                </div>
              </div>
              <button type="button" onClick={() => setDetailId(null)} className="btn-ghost btn-sm" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-4 p-4">
              <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">{detail.campaign.description || "No description yet."}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Reach", value: formatCompact(detail.reach) },
                  { label: "Engagement", value: `${detail.engagementRate.toFixed(2)}%` },
                  { label: "Published", value: String(detail.published) },
                  { label: "Scheduled", value: String(detail.scheduled) },
                ].map((metric) => (
                  <div key={metric.label} className="rounded-lg border border-[var(--app-border)] p-2">
                    <p className="text-[9.5px] uppercase tracking-wide text-[var(--text-faint)]">{metric.label}</p>
                    <p className="text-[13px] font-semibold">{metric.value}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[var(--app-border)] p-3">
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="text-[var(--text-muted)]">Budget usage</span>
                  <span className="font-medium">{formatCurrency(detail.campaign.spend)} of {formatCurrency(detail.campaign.budget)}</span>
                </div>
                <Progress value={detail.campaign.budget ? (detail.campaign.spend / detail.campaign.budget) * 100 : 0} />
              </div>
              <div>
                <h3 className="text-[12.5px] font-semibold">Post reach in campaign</h3>
                {detail.posts.length ? (
                  <AudienceBarChart
                    data={detail.posts.slice(0, 8).map((post) => ({ label: post.title.slice(0, 10), value: post.metrics?.reach ?? 0 }))}
                    color={detail.campaign.color}
                    height={170}
                  />
                ) : (
                  <p className="mt-2 rounded-lg border border-dashed border-[var(--app-border)] p-3 text-[11.5px] text-[var(--text-muted)]">No posts linked yet.</p>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-[12.5px] font-semibold">Related posts</h3>
                  <Link href="/studio" className="text-[11px] font-medium text-[var(--accent-text)] hover:underline">Create post</Link>
                </div>
                <ul className="mt-1.5 space-y-1.5">
                  {detail.posts.slice(0, 6).map((post) => (
                    <li key={post.id} className="flex items-center gap-2 rounded-lg border border-[var(--app-border)] p-2">
                      <span className="h-7 w-7 shrink-0 overflow-hidden rounded bg-[var(--surface-hover)]">
                        {post.mediaThumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={post.mediaThumb} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] font-medium">{post.title}</p>
                        <p className="text-[10px] text-[var(--text-muted)]">{post.scheduledAt ? formatDate(post.scheduledAt, { month: "short", day: "numeric" }) : "Unscheduled"}</p>
                      </div>
                      <StatusBadge status={post.status} />
                      <Link href={`/studio?post=${post.id}`} className="text-[10.5px] font-medium text-[var(--accent-text)] hover:underline">Edit</Link>
                    </li>
                  ))}
                  {detail.posts.length === 0 && <li className="text-[11.5px] text-[var(--text-muted)]">No posts linked to this campaign yet.</li>}
                </ul>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--app-border)] p-3">
              <button type="button" className="btn-secondary btn-sm" onClick={() => openEdit(detail.campaign)} disabled={!canEdit}><Pencil className="h-3.5 w-3.5" /> Edit</button>
              {detail.campaign.status !== "completed" && (
                <button type="button" className="btn-secondary btn-sm" disabled={!canEdit || pending} onClick={() => changeStatus(detail.campaign.id, "completed")}><CheckCircle2 className="h-3.5 w-3.5" /> Mark complete</button>
              )}
              {canDelete && (
                <button type="button" className="btn-danger btn-sm ml-auto" disabled={pending} onClick={() => remove(detail.campaign.id)}><Trash2 className="h-3.5 w-3.5" /> Delete</button>
              )}
            </div>
          </div>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Close campaign form" onClick={() => setFormOpen(false)} className="absolute inset-0 bg-[#20212b]/45" />
          <div className="relative z-10 max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--app-border)] p-4">
              <h2 className="text-[14px] font-semibold">{editing ? "Edit campaign" : "Create campaign"}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="btn-ghost btn-sm" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 p-4">
              <div>
                <label className="label" htmlFor="campaign-title">Campaign title</label>
                <input id="campaign-title" className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Autumn product launch" />
              </div>
              <div>
                <label className="label" htmlFor="campaign-description">Description</label>
                <textarea id="campaign-description" className="input" rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="campaign-objective">Objective</label>
                  <select id="campaign-objective" className="input" value={form.objective} onChange={(event) => setForm({ ...form, objective: event.target.value })}>
                    {OBJECTIVES.map((objective) => <option key={objective}>{objective}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="campaign-status">Status</label>
                  <select id="campaign-status" className="input" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as CampaignStatus })}>
                    {Object.entries(CAMPAIGN_STATUS_META).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="campaign-start">Start date</label>
                  <input id="campaign-start" type="date" className="input" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="campaign-end">End date</label>
                  <input id="campaign-end" type="date" className="input" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="campaign-budget">Budget (USD)</label>
                  <input id="campaign-budget" type="number" min={0} className="input" value={form.budget} onChange={(event) => setForm({ ...form, budget: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="campaign-color">Accent colour</label>
                  <input id="campaign-color" type="color" className="input !py-1" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} />
                </div>
              </div>
              <div>
                <span className="label">Platforms</span>
                <div className="flex flex-wrap gap-1.5">
                  {accounts.map((account) => (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          platforms: prev.platforms.includes(account.platform)
                            ? prev.platforms.filter((platform) => platform !== account.platform)
                            : [...prev.platforms, account.platform],
                        }))
                      }
                      className={cn("chip", form.platforms.includes(account.platform) && "chip-active")}
                    >
                      <PlatformIcon platform={account.platform} size="xs" muted={!form.platforms.includes(account.platform)} />
                      {PLATFORM_META[account.platform].name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--app-border)] p-3">
              <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary btn-sm">Cancel</button>
              <button type="button" disabled={pending || !canEdit} onClick={submit} className="btn-primary btn-sm">
                {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {editing ? "Save changes" : "Create campaign"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
