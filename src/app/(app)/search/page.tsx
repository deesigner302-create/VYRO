import Link from "next/link";
import { CalendarDays, FileText, Image as ImageIcon, Megaphone, Search, Users } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getCampaigns, getInbox, getMedia, getPosts, getTeam } from "@/lib/data";
import { postMediaSrc } from "@/lib/media";
import { PLATFORM_META } from "@/lib/constants";
import { Avatar, Badge, Card, CardHeader, EmptyState, PageHeader, PlatformIcon, StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const session = await requireSession();
  const query = (params.q ?? "").trim().toLowerCase();

  const [posts, media, campaigns, inbox, team] = await Promise.all([
    getPosts(session.workspace.id),
    getMedia(session.workspace.id),
    getCampaigns(session.workspace.id),
    getInbox(session.workspace.id),
    getTeam(session.workspace.id),
  ]);

  const matchedPosts = query ? posts.filter((post) => `${post.title} ${post.caption} ${post.hashtags.join(" ")}`.toLowerCase().includes(query)).slice(0, 8) : [];
  const matchedMedia = query ? media.filter((asset) => `${asset.name} ${asset.tags.join(" ")}`.toLowerCase().includes(query)).slice(0, 8) : [];
  const matchedCampaigns = query ? campaigns.filter((campaign) => `${campaign.title} ${campaign.description}`.toLowerCase().includes(query)).slice(0, 6) : [];
  const matchedThreads = query ? inbox.threads.filter((thread) => `${thread.participantName} ${thread.participantHandle} ${thread.preview}`.toLowerCase().includes(query)).slice(0, 6) : [];
  const matchedMembers = query ? team.filter((member) => `${member.name} ${member.email} ${member.role}`.toLowerCase().includes(query)) : [];
  const total = matchedPosts.length + matchedMedia.length + matchedCampaigns.length + matchedThreads.length + matchedMembers.length;

  return (
    <div className="space-y-4">
      <PageHeader
        title={query ? `Search results for “${params.q}”` : "Search"}
        description={query ? `${total} results across posts, media, campaigns, conversations and team.` : "Search across your entire workspace from the top bar."}
        actions={<Badge tone="violet">Workspace search</Badge>}
      />

      {!query && (
        <Card>
          <EmptyState icon={Search} title="Start typing to search" description="Use the search field in the top bar to find posts, media, campaigns, conversations and teammates." />
        </Card>
      )}

      {query && total === 0 && (
        <Card>
          <EmptyState icon={Search} title="No matches found" description="Try a shorter phrase, a campaign name, or a platform such as Instagram." />
        </Card>
      )}

      {matchedPosts.length > 0 && (
        <Card>
          <CardHeader title="Content" subtitle={`${matchedPosts.length} matching posts`} action={<Link href="/queue" className="btn-ghost btn-sm">Open queue</Link>} />
          <ul className="divide-y divide-[#f4f4f8] px-2 pb-2">
            {matchedPosts.map((post) => {
              const src = postMediaSrc(post);
              return (
                <li key={post.id}>
                  <Link href={`/studio?post=${post.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-[var(--surface-hover)]">
                    <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[var(--surface-hover)]">
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={post.mediaThumb ?? src} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium">{post.title}</span>
                      <span className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
                        <CalendarDays className="h-3 w-3" /> {formatDateTime(post.scheduledAt)}
                        {post.campaignTitle ? ` · ${post.campaignTitle}` : ""}
                      </span>
                    </span>
                    <span className="flex -space-x-1">
                      {post.platforms.map((platform) => <PlatformIcon key={platform} platform={platform} size="xs" />)}
                    </span>
                    <StatusBadge status={post.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {matchedMedia.length > 0 && (
        <Card>
          <CardHeader title="Media" subtitle={`${matchedMedia.length} matching assets`} action={<Link href="/library" className="btn-ghost btn-sm">Open library</Link>} />
          <div className="grid gap-2 p-3 sm:grid-cols-4">
            {matchedMedia.map((asset) => (
              <Link key={asset.id} href="/library" className="overflow-hidden rounded-xl border border-[var(--app-border)] transition hover:border-[var(--accent-border)]">
                <span className="block aspect-[4/3] bg-[var(--surface-hover)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset.thumbnailUrl ?? asset.url ?? `/api/media/${asset.id}`} alt={asset.name} className="h-full w-full object-cover" />
                </span>
                <span className="block truncate px-2 py-1.5 text-[11px] font-medium">{asset.name}</span>
              </Link>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {matchedCampaigns.length > 0 && (
          <Card>
            <CardHeader title="Campaigns" subtitle={`${matchedCampaigns.length} matching`} />
            <ul className="divide-y divide-[#f4f4f8] p-2">
              {matchedCampaigns.map((campaign) => (
                <li key={campaign.id}>
                  <Link href={`/campaigns?campaign=${campaign.id}`} className="flex items-center gap-2 rounded-lg px-2 py-2 transition hover:bg-[var(--surface-hover)]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `${campaign.color}18`, color: campaign.color }}>
                      <Megaphone className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium">{campaign.title}</span>
                      <span className="block text-[10px] text-[var(--text-muted)]">{campaign.objective} · {campaign.status}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {matchedThreads.length > 0 && (
          <Card>
            <CardHeader title="Inbox" subtitle={`${matchedThreads.length} matching conversations`} />
            <ul className="divide-y divide-[#f4f4f8] p-2">
              {matchedThreads.map((thread) => (
                <li key={thread.id}>
                  <Link href="/inbox" className="flex items-center gap-2 rounded-lg px-2 py-2 transition hover:bg-[var(--surface-hover)]">
                    <Avatar name={thread.participantName} color={thread.avatarColor} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium">{thread.participantName}</span>
                      <span className="block truncate text-[10px] text-[var(--text-muted)]">{thread.preview}</span>
                    </span>
                    <PlatformIcon platform={thread.platform} size="xs" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {matchedMembers.length > 0 && (
          <Card>
            <CardHeader title="Team" subtitle={`${matchedMembers.length} matching people`} />
            <ul className="divide-y divide-[#f4f4f8] p-2">
              {matchedMembers.map((member) => (
                <li key={member.memberId}>
                  <Link href="/settings?tab=team" className="flex items-center gap-2 rounded-lg px-2 py-2 transition hover:bg-[var(--surface-hover)]">
                    <Avatar name={member.name} color={member.avatarColor} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium">{member.name}</span>
                      <span className="block truncate text-[10px] text-[var(--text-muted)]">{member.email}</span>
                    </span>
                    <Badge tone="violet" className="capitalize">{member.role}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
        <FileText className="h-3.5 w-3.5" />
        <span>Search covers content, media names and tags, campaigns, conversations and team members.</span>
        <span className="ml-auto flex items-center gap-1">
          <ImageIcon className="h-3 w-3" /> {media.length} assets
          <Users className="ml-2 h-3 w-3" /> {team.length} members
          <PlatformIcon platform="instagram" size="xs" muted /> {PLATFORM_META.instagram.name}
        </span>
      </div>
    </div>
  );
}
