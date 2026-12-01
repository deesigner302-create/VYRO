"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FolderPlus,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { createFolder, deleteMedia, moveMedia, renameMedia, uploadMedia } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Badge, Card, DemoBadge, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { formatBytes } from "@/lib/media";
import { cn } from "@/lib/utils";

type Asset = {
  id: string;
  name: string;
  kind: "image" | "video";
  folderId: string | null;
  tags: string[];
  src: string;
  thumb: string;
  sizeBytes: number;
  credit: string | null;
  createdAt: string;
};

export function MediaLibrary({
  role,
  assets,
  folders,
}: {
  role: string;
  assets: Asset[];
  folders: { id: string; name: string }[];
}) {
  const router = useRouter();
  const { push } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [kind, setKind] = useState<"all" | "image" | "video">("all");
  const [folderId, setFolderId] = useState("all");
  const [tag, setTag] = useState("all");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState<Asset | null>(null);
  const [renaming, setRenaming] = useState<Asset | null>(null);
  const [newName, setNewName] = useState("");
  const [folderModal, setFolderModal] = useState(false);
  const [folderName, setFolderName] = useState("");
  const canEdit = role !== "viewer";

  const tags = useMemo(() => [...new Set(assets.flatMap((asset) => asset.tags))].sort(), [assets]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return assets
      .filter((asset) => (kind === "all" ? true : asset.kind === kind))
      .filter((asset) => (folderId === "all" ? true : folderId === "none" ? !asset.folderId : asset.folderId === folderId))
      .filter((asset) => (tag === "all" ? true : asset.tags.includes(tag)))
      .filter((asset) => (term ? `${asset.name} ${asset.tags.join(" ")}`.toLowerCase().includes(term) : true));
  }, [assets, kind, folderId, tag, search]);

  const totalSize = assets.reduce((sum, asset) => sum + asset.sizeBytes, 0);
  const uploadedCount = assets.filter((asset) => !asset.credit?.includes("Pexels")).length;

  const upload = (file: File | undefined) => {
    if (!file) return;
    if (!canEdit) {
      push({ title: "Read-only role", description: "Viewers can't upload media.", variant: "error" });
      return;
    }
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    if (folderId !== "all" && folderId !== "none") formData.append("folderId", folderId);
    startTransition(async () => {
      const result = await uploadMedia(formData);
      setUploading(false);
      push({
        title: result.ok ? "Upload complete" : "Upload failed",
        description: result.message ?? result.error,
        variant: result.ok ? "success" : "error",
      });
      if (result.ok) router.refresh();
    });
  };

  const run = (task: () => Promise<{ ok: boolean; error?: string; message?: string }>, close = false) => {
    startTransition(async () => {
      const result = await task();
      push({ title: result.ok ? "Library updated" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) {
        if (close) setRenaming(null);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <DemoBadge label="Stored assets" />
            <span className="text-[11.5px] text-[var(--text-muted)]">
              {assets.length} assets · {formatBytes(totalSize)} · {uploadedCount} uploaded
            </span>
          </div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">Content library</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Upload images and video, organise folders and reuse assets in the content studio. Files are stored in the
            workspace database and served through a private endpoint.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary btn-sm" onClick={() => setFolderModal(true)} disabled={!canEdit}>
            <FolderPlus className="h-3.5 w-3.5" /> New folder
          </button>
          <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={(event) => upload(event.target.files?.[0])} />
          <button type="button" className="btn-primary btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading || !canEdit}>
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Upload media
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[210px_1fr]">
        <Card className="h-fit p-2.5">
          <p className="px-1.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">Folders</p>
          <button
            type="button"
            onClick={() => setFolderId("all")}
            className={cn("nav-item w-full !py-1.5 text-[12px]", folderId === "all" && "nav-item-active")}
          >
            All assets <span className="ml-auto text-[10px] text-[var(--text-faint)]">{assets.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setFolderId("none")}
            className={cn("nav-item w-full !py-1.5 text-[12px]", folderId === "none" && "nav-item-active")}
          >
            Unfiled <span className="ml-auto text-[10px] text-[var(--text-faint)]">{assets.filter((asset) => !asset.folderId).length}</span>
          </button>
          {folders.map((folder) => (
            <button
              key={folder.id}
              type="button"
              onClick={() => setFolderId(folder.id)}
              className={cn("nav-item w-full !py-1.5 text-[12px]", folderId === folder.id && "nav-item-active")}
            >
              <span className="truncate">{folder.name}</span>
              <span className="ml-auto text-[10px] text-[var(--text-faint)]">{assets.filter((asset) => asset.folderId === folder.id).length}</span>
            </button>
          ))}
          <div className="mt-2 rounded-lg border border-[var(--app-border)] bg-[var(--surface-soft)] p-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">Tip</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--text-muted)]">
              Select an asset to preview, rename, move or delete it. Uploads are limited to 6 MB in the workspace.
            </p>
          </div>
        </Card>

        <div className="space-y-3">
          <Card className="flex flex-wrap items-center gap-2 p-2.5">
            <div className="relative min-w-[150px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-faint)]" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search assets and tags…" className="input !py-1.5 !pl-8 text-[12px]" />
            </div>
            <div className="flex rounded-lg border border-[var(--app-border)] p-0.5">
              {(["all", "image", "video"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setKind(option)}
                  className={cn(
                    "rounded-md px-2 py-1 text-[11.5px] font-medium capitalize transition",
                    kind === option ? "bg-[var(--accent-soft)] text-[var(--accent-text)]" : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            <select value={tag} onChange={(event) => setTag(event.target.value)} className="input !w-auto !py-1.5 text-[12px]">
              <option value="all">All tags</option>
              {tags.map((item) => (
                <option key={item} value={item}>
                  #{item}
                </option>
              ))}
            </select>
            <Link href="/studio" className="btn-primary btn-sm">
              <Plus className="h-3.5 w-3.5" /> Use in post
            </Link>
          </Card>

          {filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon={ImageIcon}
                title="No assets match these filters"
                description="Try a different folder, tag or search term — or upload a new file."
                action={
                  <button type="button" onClick={() => fileRef.current?.click()} className="btn-primary btn-sm">
                    <Upload className="h-3.5 w-3.5" /> Upload media
                  </button>
                }
              />
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((asset) => (
                <Card key={asset.id} className="card-hover overflow-hidden">
                  <button type="button" onClick={() => setPreview(asset)} className="relative block aspect-[4/3] w-full bg-[var(--surface-hover)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset.thumb} alt={asset.name} className="h-full w-full object-cover" />
                    <span className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-[var(--surface)]/90 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      {asset.kind === "video" ? <Video className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />} {asset.kind}
                    </span>
                    {asset.kind === "video" && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-white">
                        <Play className="h-6 w-6" />
                      </span>
                    )}
                  </button>
                  <div className="p-2.5">
                    <p className="truncate text-[12px] font-medium" title={asset.name}>{asset.name}</p>
                    <p className="text-[10.5px] text-[var(--text-faint)]">
                      {formatBytes(asset.sizeBytes)} · {formatDate(asset.createdAt, { month: "short", day: "numeric" })}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {asset.tags.slice(0, 3).map((item) => (
                        <Badge key={item} tone="violet">#{item}</Badge>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-1 border-t border-[var(--app-border)] pt-2">
                      <select
                        aria-label={`Move ${asset.name}`}
                        value={asset.folderId ?? ""}
                        disabled={!canEdit}
                        onChange={(event) => run(() => moveMedia(asset.id, event.target.value || null))}
                        className="input !w-auto !px-1.5 !py-1 text-[10.5px]"
                      >
                        <option value="">Unfiled</option>
                        {folders.map((folder) => (
                          <option key={folder.id} value={folder.id}>{folder.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn-ghost btn-sm ml-auto !px-1.5"
                        title="Rename asset"
                        onClick={() => {
                          setRenaming(asset);
                          setNewName(asset.name);
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button type="button" className="btn-ghost btn-sm !px-1.5 text-rose-600" title="Delete asset" onClick={() => run(() => deleteMedia(asset.id))}>
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Close preview" onClick={() => setPreview(null)} className="absolute inset-0 bg-[#20212b]/50" />
          <div className="relative z-10 max-h-[88vh] w-full max-w-[720px] overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--app-border)] p-3.5">
              <div>
                <p className="text-[13px] font-semibold">{preview.name}</p>
                <p className="text-[10.5px] text-[var(--text-muted)]">{preview.credit ?? "Workspace asset"}</p>
              </div>
              <button type="button" onClick={() => setPreview(null)} className="btn-ghost btn-sm" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-[var(--surface-soft)] p-3">
              {preview.kind === "video" ? (
                <video src={preview.src} controls poster={preview.thumb} className="max-h-[420px] w-full rounded-xl bg-black" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.src} alt={preview.name} className="max-h-[440px] w-full rounded-xl object-contain" />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 p-3">
              <Badge tone="violet">{preview.kind}</Badge>
              <Badge>{formatBytes(preview.sizeBytes)}</Badge>
              {preview.tags.map((item) => <Badge key={item}>#{item}</Badge>)}
              <Link href="/studio" className="btn-primary btn-sm ml-auto">Use in a post</Link>
            </div>
          </div>
        </div>
      )}

      {renaming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Close rename" onClick={() => setRenaming(null)} className="absolute inset-0 bg-[#20212b]/45" />
          <div className="relative z-10 w-full max-w-[380px] rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] p-4 shadow-2xl">
            <h2 className="text-[14px] font-semibold">Rename asset</h2>
            <input value={newName} onChange={(event) => setNewName(event.target.value)} className="input mt-3" aria-label="Asset name" />
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setRenaming(null)} className="btn-secondary btn-sm">Cancel</button>
              <button type="button" disabled={pending} onClick={() => run(() => renameMedia(renaming.id, newName), true)} className="btn-primary btn-sm">Save name</button>
            </div>
          </div>
        </div>
      )}

      {folderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Close folder dialog" onClick={() => setFolderModal(false)} className="absolute inset-0 bg-[#20212b]/45" />
          <div className="relative z-10 w-full max-w-[380px] rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] p-4 shadow-2xl">
            <h2 className="text-[14px] font-semibold">Create folder</h2>
            <input value={folderName} onChange={(event) => setFolderName(event.target.value)} placeholder="e.g. Launch assets" className="input mt-3" aria-label="Folder name" />
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setFolderModal(false)} className="btn-secondary btn-sm">Cancel</button>
              <button
                type="button"
                disabled={pending || folderName.trim().length < 2}
                onClick={() =>
                  startTransition(async () => {
                    const result = await createFolder(folderName);
                    push({ title: result.ok ? "Folder created" : "Could not create folder", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
                    if (result.ok) {
                      setFolderModal(false);
                      setFolderName("");
                      router.refresh();
                    }
                  })
                }
                className="btn-primary btn-sm"
              >
                Create folder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
