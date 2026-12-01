import { requireSession } from "@/lib/auth";
import { getAccounts, getCampaigns, getPosts } from "@/lib/data";
import { toClientPost } from "@/lib/serialize";
import { CampaignBoard } from "./campaign-board";

export const dynamic = "force-dynamic";

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ campaign?: string }> }) {
  const params = await searchParams;
  const session = await requireSession();
  const [campaigns, posts, accounts] = await Promise.all([
    getCampaigns(session.workspace.id),
    getPosts(session.workspace.id),
    getAccounts(session.workspace.id),
  ]);

  return (
    <CampaignBoard
      role={session.role}
      initialCampaignId={params.campaign ?? null}
      campaigns={campaigns.map((campaign) => ({
        id: campaign.id,
        title: campaign.title,
        description: campaign.description,
        objective: campaign.objective,
        budget: Number(campaign.budget),
        spend: Number(campaign.spend),
        startDate: campaign.startDate,
        endDate: campaign.endDate,
        status: campaign.status,
        color: campaign.color,
        platforms: campaign.platforms,
        accountIds: campaign.accountIds,
      }))}
      posts={posts.map(toClientPost)}
      accounts={accounts.map((account) => ({ id: account.id, platform: account.platform, handle: account.handle }))}
    />
  );
}
