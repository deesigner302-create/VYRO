import { requireSession } from "@/lib/auth";
import { getAccounts, getCampaigns, getMedia, getPosts } from "@/lib/data";
import { Composer } from "./composer";

export const dynamic = "force-dynamic";

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ post?: string }> }) {
  const params = await searchParams;
  const session = await requireSession();
  const [accounts, campaigns, media, posts] = await Promise.all([
    getAccounts(session.workspace.id),
    getCampaigns(session.workspace.id),
    getMedia(session.workspace.id),
    getPosts(session.workspace.id),
  ]);

  const editing = params.post ? posts.find((post) => post.id === params.post) : undefined;

  return (
    <Composer
      role={session.role}
      approvalRequired={session.workspace.settings?.approvalRequired ?? true}
      accounts={accounts.map((account) => ({
        platform: account.platform,
        handle: account.handle,
        displayName: account.displayName,
        status: account.status,
      }))}
      campaigns={campaigns
        .filter((campaign) => campaign.status !== "archived")
        .map((campaign) => ({ id: campaign.id, title: campaign.title, color: campaign.color, status: campaign.status }))}
      media={media.map((asset) => ({
        id: asset.id,
        name: asset.name,
        kind: asset.kind,
        src: asset.url ?? `/api/media/${asset.id}`,
        thumb: asset.thumbnailUrl ?? asset.url ?? `/api/media/${asset.id}`,
        tags: asset.tags,
      }))}
      editing={
        editing
          ? {
              id: editing.id,
              title: editing.title,
              caption: editing.caption,
              hashtags: editing.hashtags.join(" "),
              platforms: editing.platforms,
              campaignId: editing.campaignId,
              mediaId: editing.mediaId,
              scheduledAt: editing.scheduledAt ? toLocalInput(editing.scheduledAt) : "",
              status: editing.status,
            }
          : null
      }
    />
  );
}

function toLocalInput(date: Date) {
  const pad = (value: number) => `${value}`.padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
