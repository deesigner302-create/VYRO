import { requireSession } from "@/lib/auth";
import { getAccounts, getCampaigns, getPosts } from "@/lib/data";
import { toClientPost } from "@/lib/serialize";
import { PlannerBoard } from "./planner-board";

export const dynamic = "force-dynamic";

export default async function PlannerPage() {
  const session = await requireSession();
  const [posts, campaigns, accounts] = await Promise.all([
    getPosts(session.workspace.id),
    getCampaigns(session.workspace.id),
    getAccounts(session.workspace.id),
  ]);

  return (
    <PlannerBoard
      role={session.role}
      posts={posts.map(toClientPost)}
      campaigns={campaigns.map((campaign) => ({ id: campaign.id, title: campaign.title, color: campaign.color }))}
      accounts={accounts.map((account) => ({ platform: account.platform, handle: account.handle }))}
      weekStartsMonday={session.workspace.settings?.weekStart !== "sunday"}
    />
  );
}
