import { requireSession } from "@/lib/auth";
import { getFolders, getMedia } from "@/lib/data";
import { MediaLibrary } from "./media-library";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const session = await requireSession();
  const [media, folders] = await Promise.all([getMedia(session.workspace.id), getFolders(session.workspace.id)]);

  return (
    <MediaLibrary
      role={session.role}
      assets={media.map((asset) => ({
        id: asset.id,
        name: asset.name,
        kind: asset.kind,
        folderId: asset.folderId,
        tags: asset.tags,
        src: asset.url ?? `/api/media/${asset.id}`,
        thumb: asset.thumbnailUrl ?? asset.url ?? `/api/media/${asset.id}`,
        sizeBytes: asset.sizeBytes,
        credit: asset.credit,
        createdAt: asset.createdAt.toISOString(),
      }))}
      folders={folders.map((folder) => ({ id: folder.id, name: folder.name }))}
    />
  );
}
