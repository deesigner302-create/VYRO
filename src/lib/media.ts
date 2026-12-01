export function assetSrc(asset: { id: string; url: string | null } | null | undefined) {
  if (!asset) return null;
  return asset.url ?? `/api/media/${asset.id}`;
}

export function postMediaSrc(post: { mediaId: string | null; mediaUrl: string | null }) {
  if (post.mediaUrl) return post.mediaUrl;
  if (post.mediaId) return `/api/media/${post.mediaId}`;
  return null;
}

export function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
