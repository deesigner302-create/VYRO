"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ImagePlus,
  Info,
  Loader2,
  Play,
  Save,
  Send,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { Platform } from "@/db/schema";
import { PLATFORM_META, POST_STATUS_META } from "@/lib/constants";
import { savePost, uploadMedia } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Badge, Card, DemoBadge, PlatformIcon } from "@/components/ui";
import { cn, formatNumber } from "@/lib/utils";

type MediaOption = { id: string; name: string; kind: "image" | "video"; src: string; thumb: string; tags: string[] };
type EditingPost = {
  id: string;
  title: string;
  caption: string;
  hashtags: string;
  platforms: Platform[];
  campaignId: string | null;
  mediaId: string | null;
  scheduledAt: string;
  status: string;
};

const PREVIEW_TABS: Platform[] = ["instagram", "facebook", "tiktok", "linkedin", "youtube"];

export function Composer({
  role,
  approvalRequired,
  accounts,
  campaigns,
  media,
  editing,
}: {
  role: string;
  approvalRequired: boolean;
  accounts: { platform: Platform; handle: string; displayName: string; status: string }[];
  campaigns: { id: string; title: string; color: string; status: string }[];
  media: MediaOption[];
  editing: EditingPost | null;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const defaultSchedule = useMemo(() => {
    const date = new Date(Date.now() + 86400000);
    date.setMinutes(0, 0, 0);
    const pad = (value: number) => `${value}`.padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:00`;
  }, []);

  const [title, setTitle] = useState(editing?.title ?? "");
  const [caption, setCaption] = useState(editing?.caption ?? "");
  const [hashtags, setHashtags] = useState(editing?.hashtags ?? "#vyrostudio #contentplan");
  const [platforms, setPlatforms] = useState<Platform[]>(
    editing?.platforms?.length ? editing.platforms : accounts[0] ? [accounts[0].platform] : ["instagram"],
  );
  const [campaignId, setCampaignId] = useState(editing?.campaignId ?? "");
  const [mediaId, setMediaId] = useState(editing?.mediaId ?? media[0]?.id ?? "");
  const [assets, setAssets] = useState<MediaOption[]>(media);
  const [scheduledAt, setScheduledAt] = useState(editing?.scheduledAt || defaultSchedule);
  const [previewPlatform, setPreviewPlatform] = useState<Platform>(platforms[0] ?? "instagram");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const selectedMedia = assets.find((asset) => asset.id === mediaId) ?? null;
  const selectedAccount = accounts.find((account) => account.platform === previewPlatform);
  const canEdit = role !== "viewer";
  const captionWithTags = `${caption}${hashtags.trim() ? `\n\n${hashtags.trim()}` : ""}`;

  const validate = () => {
    const issues: string[] = [];
    if (title.trim().length < 3) issues.push("Add a post title (at least 3 characters).");
    if (caption.trim().length < 5) issues.push("Write a caption before you publish.");
    if (!platforms.length) issues.push("Select at least one social platform.");
    if (!scheduledAt) issues.push("Pick a schedule date and time.");
    setErrors(issues);
    return issues.length === 0;
  };

  const submit = (mode: "draft" | "schedule" | "publish") => {
    if (!canEdit) {
      push({ title: "Read-only role", description: "Viewers can't create content. Ask an admin for editor access.", variant: "error" });
      return;
    }
    if (mode !== "draft" && !validate()) {
      push({ title: "Check the highlighted fields", description: "A few required details are missing.", variant: "error" });
      return;
    }
    if (mode === "draft" && title.trim().length < 3) {
      setErrors(["Add a title with at least 3 characters before saving a draft."]);
      return;
    }
    startTransition(async () => {
      const result = await savePost({
        id: editing?.id,
        title,
        caption,
        hashtags,
        platforms,
        campaignId: campaignId || null,
        mediaId: mediaId || null,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        mode,
      });
      if (!result.ok) {
        push({ title: "Could not save post", description: result.error, variant: "error" });
        setErrors([result.error ?? "Unknown error"]);
        return;
      }
      push({
        title: mode === "publish" ? "Saved to workspace" : mode === "schedule" ? "Added to calendar" : "Draft saved",
        description: result.message,
        variant: "success",
      });
      if (mode === "draft") {
        if (result.id && !editing) router.push(`/studio?post=${result.id}`);
        else router.refresh();
      } else {
        router.push("/queue");
      }
    });
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("tags", "studio-upload");
    startTransition(async () => {
      const result = await uploadMedia(formData);
      setUploading(false);
      if (!result.ok || !result.id) {
        push({ title: "Upload failed", description: result.error, variant: "error" });
        return;
      }
      const next: MediaOption = {
        id: result.id,
        name: file.name,
        kind: file.type.startsWith("video") ? "video" : "image",
        src: `/api/media/${result.id}`,
        thumb: `/api/media/${result.id}`,
        tags: ["studio-upload"],
      };
      setAssets((prev) => [next, ...prev]);
      setMediaId(next.id);
      push({ title: "Media uploaded", description: "Stored in your workspace content library.", variant: "success" });
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/planner" className="mb-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--text-muted)] transition hover:text-[var(--text-primary)]">
            <ArrowLeft className="h-3 w-3" /> Back to planner
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">
              {editing ? "Edit content" : "Content studio"}
            </h1>
            {editing ? (
              <span className={cn("badge", POST_STATUS_META[editing.status as keyof typeof POST_STATUS_META]?.className)}>
                {POST_STATUS_META[editing.status as keyof typeof POST_STATUS_META]?.label ?? editing.status}
              </span>
            ) : (
              <DemoBadge label="Publishing setup" />
            )}
          </div>
          <p className="mt-1 max-w-2xl text-[13px] text-[var(--text-muted)]">
            Write, preview and organize your posts in one place. External publishing requires a connected platform.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={pending || !canEdit} onClick={() => submit("draft")} className="btn-secondary">
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save draft
          </button>
          <button type="button" disabled={pending || !canEdit} onClick={() => submit("schedule")} className="btn-primary">
            <CalendarClock className="h-4 w-4" /> {editing ? "Update schedule" : "Schedule post"}
          </button>
        </div>
      </div>

      {!canEdit && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12px] text-amber-800">
          Your viewer role is read-only. You can explore the composer, but saving is blocked on the server.
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">Post details</h2>
              <span className="text-[11px] text-[var(--text-faint)]">{caption.length}/2200</span>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="label" htmlFor="post-title">
                  Post title <span className="text-rose-500">*</span>
                </label>
                <input
                  id="post-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Aura line: the making of the campaign"
                  className="input"
                />
                <p className="field-hint">Internal title used across the planner and queue — not published.</p>
              </div>
              <div>
                <label className="label" htmlFor="post-caption">
                  Caption <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="post-caption"
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  rows={5}
                  maxLength={2200}
                  placeholder="Write the caption your audience will see…"
                  className="input resize-y"
                />
              </div>
              <div>
                <label className="label" htmlFor="post-hashtags">
                  Hashtags
                </label>
                <input
                  id="post-hashtags"
                  value={hashtags}
                  onChange={(event) => setHashtags(event.target.value)}
                  placeholder="#vyrostudio #creativeops"
                  className="input"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {hashtags
                    .split(/[\s,]+/)
                    .filter(Boolean)
                    .slice(0, 8)
                    .map((tag, index) => (
                      <Badge key={`${tag}-${index}`} tone="violet">
                        {tag.startsWith("#") ? tag : `#${tag}`}
                      </Badge>
                    ))}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="post-campaign">
                    Campaign
                  </label>
                  <select
                    id="post-campaign"
                    value={campaignId}
                    onChange={(event) => setCampaignId(event.target.value)}
                    className="input"
                  >
                    <option value="">No campaign</option>
                    {campaigns.map((campaign) => (
                      <option key={campaign.id} value={campaign.id}>
                        {campaign.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="post-schedule">
                    Schedule <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="post-schedule"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(event) => setScheduledAt(event.target.value)}
                    className="input"
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">Platforms</h2>
              <button type="button" onClick={() => setPickerOpen(true)} className="btn-ghost btn-sm">
                Open library
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {accounts.map((account) => {
                const selected = platforms.includes(account.platform);
                return (
                  <button
                    key={account.platform}
                    type="button"
                    onClick={() =>
                      setPlatforms((prev) =>
                        prev.includes(account.platform)
                          ? prev.length > 1
                            ? prev.filter((platform) => platform !== account.platform)
                            : prev
                          : [...prev, account.platform],
                      )
                    }
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition",
                      selected ? "border-[var(--accent-border)] bg-[var(--accent-soft)]" : "border-[var(--app-border)] hover:border-[var(--app-border)]",
                    )}
                    aria-pressed={selected}
                  >
                    <PlatformIcon platform={account.platform} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium">{PLATFORM_META[account.platform].name}</span>
                      <span className="block truncate text-[10.5px] text-[var(--text-muted)]">{account.handle}</span>
                    </span>
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                        selected ? "border-[#635bdb] bg-[#635bdb] text-white" : "border-[var(--app-border)]",
                      )}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10.5px] text-[var(--text-faint)]">
              Choose a platform to preview formatting. External publishing requires an authorized connection.
            </p>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">Media</h2>
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(event) => upload(event.target.files?.[0])}
                />
                <button type="button" disabled={uploading || !canEdit} onClick={() => fileInput.current?.click()} className="btn-secondary btn-sm">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Upload
                </button>
                <button type="button" onClick={() => setPickerOpen(true)} className="btn-secondary btn-sm">
                  <ImagePlus className="h-3.5 w-3.5" /> Choose
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedMedia ? (
                <div className="flex w-full items-center gap-3 rounded-xl border border-[var(--app-border)] p-2">
                  <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-[var(--surface-hover)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={selectedMedia.thumb} alt="" className="h-full w-full object-cover" />
                    {selectedMedia.kind === "video" && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                        <Play className="h-4 w-4" />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium">{selectedMedia.name}</span>
                    <span className="block text-[10.5px] uppercase tracking-wide text-[var(--text-muted)]">{selectedMedia.kind}</span>
                  </span>
                  <button type="button" onClick={() => setMediaId("")} className="btn-ghost btn-sm" aria-label="Remove media">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-[var(--app-border)] p-4 text-center text-[12px] text-[var(--text-muted)]">
                  No media selected. Text-only posts are supported, but images and video perform better.
                </p>
              )}
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="text-[14px] font-semibold">Before you publish</h2>
            <ul className="mt-2 space-y-1.5 text-[12px] text-[var(--text-secondary)]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                Required: title, caption, at least one platform and a schedule time.
              </li>
              <li className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#a99bff]" />
                {approvalRequired
                  ? "This workspace requires approval. Editors submit for review; admins and owners can schedule immediately."
                  : "Approval is disabled for this workspace, so editors can schedule directly."}
              </li>
              <li className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#a99bff]" />
                Automatic publishing is not enabled. Prepare your content here and publish manually on the platform.
              </li>
            </ul>
            {errors.length > 0 && (
              <ul className="mt-3 space-y-1 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11.5px] text-rose-700">
                {errors.map((error) => (
                  <li key={error}>• {error}</li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" disabled={pending || !canEdit} onClick={() => submit("draft")} className="btn-secondary" title="Direct publishing requires an external platform connection">
                <Send className="h-3.5 w-3.5" /> Save for publishing
              </button>
              <button type="button" disabled={pending || !canEdit} onClick={() => submit("schedule")} className="btn-primary">
                <CalendarClock className="h-3.5 w-3.5" /> {editing ? "Update calendar" : "Add to calendar"}
              </button>
            </div>
          </Card>
        </div>

        <div className="space-y-4 xl:sticky xl:top-[84px] xl:self-start">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--app-border)] px-4 py-3">
              <h2 className="text-[13.5px] font-semibold">Live preview</h2>
              <DemoBadge label="Not published" />
            </div>
            <div className="flex gap-1 overflow-x-auto border-b border-[var(--app-border)] px-2 py-1.5">
              {PREVIEW_TABS.filter((platform) => accounts.some((account) => account.platform === platform)).map((platform) => (
                <button
                  key={platform}
                  type="button"
                  onClick={() => setPreviewPlatform(platform)}
                  className={cn("chip shrink-0", previewPlatform === platform && "chip-active")}
                >
                  <PlatformIcon platform={platform} size="xs" muted={previewPlatform !== platform} />
                  {PLATFORM_META[platform].short}
                </button>
              ))}
            </div>
            <div className="bg-[var(--surface-soft)] p-3.5">
              <PlatformPreview
                platform={previewPlatform}
                account={selectedAccount}
                caption={captionWithTags}
                title={title}
                media={selectedMedia}
              />
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="text-[13px] font-semibold">Post summary</h2>
            <dl className="mt-2 space-y-1.5 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Platforms</dt>
                <dd className="flex items-center gap-1">
                  {platforms.map((platform) => (
                    <PlatformIcon key={platform} platform={platform} size="xs" />
                  ))}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Campaign</dt>
                <dd className="max-w-[60%] truncate font-medium">
                  {campaigns.find((campaign) => campaign.id === campaignId)?.title ?? "None"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Scheduled</dt>
                <dd className="font-medium">
                  {scheduledAt ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(scheduledAt)) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Caption length</dt>
                <dd className="font-medium">{formatNumber(caption.length)} characters</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Media</dt>
                <dd className="max-w-[60%] truncate font-medium">{selectedMedia?.name ?? "Text only"}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Created by role</dt>
                <dd className="font-medium capitalize">{role}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      {pickerOpen && (
        <MediaPicker
          assets={assets}
          selectedId={mediaId}
          onClose={() => setPickerOpen(false)}
          onSelect={(id) => {
            setMediaId(id);
            setPickerOpen(false);
          }}
          onUpload={upload}
          uploading={uploading}
        />
      )}
    </div>
  );
}

function MediaPicker({
  assets,
  selectedId,
  onClose,
  onSelect,
  onUpload,
  uploading,
}: {
  assets: MediaOption[];
  selectedId: string;
  onClose: () => void;
  onSelect: (id: string) => void;
  onUpload: (file?: File) => void;
  uploading: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-[#20212b]/45" aria-label="Close media picker" onClick={onClose} />
      <div className="relative z-10 flex max-h-[82vh] w-full max-w-[720px] flex-col overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--app-border)] px-4 py-3">
          <div>
            <h2 className="text-[14px] font-semibold">Content library</h2>
            <p className="text-[11.5px] text-[var(--text-muted)]">Choose an existing asset or upload a new file.</p>
          </div>
          <div className="flex items-center gap-1.5">
            <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={(event) => onUpload(event.target.files?.[0])} />
            <button type="button" onClick={() => fileRef.current?.click()} className="btn-secondary btn-sm" disabled={uploading}>
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Upload
            </button>
            <button type="button" onClick={onClose} className="btn-ghost btn-sm" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="scroll-thin grid flex-1 gap-2 overflow-y-auto p-3 sm:grid-cols-3">
          {assets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => onSelect(asset.id)}
              className={cn(
                "overflow-hidden rounded-xl border text-left transition",
                selectedId === asset.id ? "border-[#635bdb] ring-2 ring-[var(--accent-border)]" : "border-[var(--app-border)] hover:border-[var(--app-border)]",
              )}
            >
              <span className="relative block h-24 w-full bg-[var(--surface-hover)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset.thumb} alt="" className="h-full w-full object-cover" />
                {asset.kind === "video" && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                    <Play className="h-4 w-4" />
                  </span>
                )}
              </span>
              <span className="block truncate px-2 py-1.5 text-[11.5px] font-medium">{asset.name}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-[var(--app-border)] px-4 py-2.5">
          <Link href="/library" className="text-[11.5px] font-medium text-[var(--accent-text)] hover:underline">
            Manage library →
          </Link>
          <button type="button" onClick={onClose} className="btn-secondary btn-sm">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function PlatformPreview({
  platform,
  account,
  caption,
  title,
  media,
}: {
  platform: Platform;
  account: { handle: string; displayName: string } | undefined;
  caption: string;
  title: string;
  media: MediaOption | null;
}) {
  const handle = account?.handle ?? "@vyro.studio";
  const name = account?.displayName ?? "Vyro Studio";

  const image = (
    <span className="relative block w-full overflow-hidden bg-[var(--surface-hover)]">
      {media ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={media.thumb} alt="" className="aspect-square w-full object-cover" />
          {media.kind === "video" && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-white">
              <Play className="h-7 w-7" />
            </span>
          )}
        </>
      ) : (
        <span className="flex aspect-square w-full items-center justify-center text-[11px] text-[var(--text-faint)]">No media</span>
      )}
    </span>
  );

  if (platform === "instagram") {
    return (
      <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-xl border border-[var(--app-border)] bg-[var(--surface)]">
        <div className="flex items-center gap-2 px-2.5 py-2">
          <span className="h-6 w-6 rounded-full bg-gradient-to-br from-[#A99BFF] to-[#635BDB]" />
          <span className="text-[11.5px] font-semibold">{handle}</span>
          <span className="ml-auto text-[var(--text-faint)]">•••</span>
        </div>
        {image}
        <div className="px-2.5 py-2">
          <p className="text-[12px] font-semibold text-[var(--text-primary)]">♡ &nbsp; ◯ &nbsp; ⇪</p>
          <p className="mt-1 line-clamp-4 whitespace-pre-line text-[11px] leading-relaxed text-[var(--text-primary)]">
            <span className="font-semibold">{handle}</span> {caption || "Your caption preview appears here."}
          </p>
        </div>
      </div>
    );
  }

  if (platform === "tiktok") {
    return (
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[240px] overflow-hidden rounded-xl border border-[#20212b]/10 bg-[#1b1b22]">
        {media ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={media.thumb} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />
        ) : null}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2.5 text-white">
          <p className="text-[11px] font-semibold">{handle}</p>
          <p className="mt-1 line-clamp-4 whitespace-pre-line text-[10px] leading-relaxed text-white/90">
            {caption || "Caption preview"}
          </p>
          <p className="mt-1.5 text-[9px] text-white/60">♪ Original sound — Vyro Studio</p>
        </div>
        <div className="absolute bottom-16 right-2 flex flex-col items-center gap-2 text-white/90">
          <span className="text-[9px]">♡ 2.4K</span>
          <span className="text-[9px]">💬 182</span>
          <span className="text-[9px]">↗ 96</span>
        </div>
      </div>
    );
  }

  if (platform === "youtube") {
    return (
      <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-xl border border-[var(--app-border)] bg-[var(--surface)]">
        <div className="relative">
          {media ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media.thumb} alt="" className="aspect-video w-full object-cover" />
          ) : (
            <div className="flex aspect-video w-full items-center justify-center bg-[#1b1b22] text-[11px] text-white/60">Thumbnail</div>
          )}
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1 py-0.5 text-[9px] text-white">0:45</span>
        </div>
        <div className="flex gap-2 p-2.5">
          <span className="h-6 w-6 shrink-0 rounded-full bg-[#E0483C]" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-[11.5px] font-semibold leading-snug">{title || "Your video title"}</p>
            <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">{name} · Preview</p>
            <p className="line-clamp-2 whitespace-pre-line text-[9.5px] text-[var(--text-muted)]">{caption}</p>
          </div>
        </div>
      </div>
    );
  }

  if (platform === "linkedin") {
    return (
      <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-xl border border-[var(--app-border)] bg-[var(--surface)]">
        <div className="flex items-center gap-2 p-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A66C2] text-[9px] font-semibold text-white">VS</span>
          <div>
            <p className="text-[11.5px] font-semibold">{name}</p>
            <p className="text-[9.5px] text-[var(--text-muted)]">1,204 followers · Just now</p>
          </div>
        </div>
        <p className="line-clamp-4 whitespace-pre-line px-2.5 pb-2 text-[11px] leading-relaxed text-[var(--text-primary)]">
          {caption || "Your LinkedIn post preview appears here."}
        </p>
        {image}
        <div className="flex items-center gap-3 px-2.5 py-2 text-[10px] text-[var(--text-muted)]">
          <span>👍 Like</span>
          <span>💬 Comment</span>
          <span>↗ Repost</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-xl border border-[var(--app-border)] bg-[var(--surface)]">
      <div className="flex items-center gap-2 p-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1877F2] text-[9px] font-semibold text-white">VS</span>
        <div>
          <p className="text-[11.5px] font-semibold">{name}</p>
          <p className="text-[9.5px] text-[var(--text-muted)]">Just now · 🌐</p>
        </div>
      </div>
      <p className="line-clamp-4 whitespace-pre-line px-2.5 pb-2 text-[11px] leading-relaxed text-[var(--text-primary)]">
        {caption || "Your Facebook post preview appears here."}
      </p>
      {image}
      <div className="flex items-center gap-3 px-2.5 py-2 text-[10px] text-[var(--text-muted)]">
        <span>👍 Like</span>
        <span>💬 Comment</span>
        <span>↗ Share</span>
      </div>
    </div>
  );
}
