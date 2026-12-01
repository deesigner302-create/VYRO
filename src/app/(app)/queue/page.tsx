import { requireSession } from "@/lib/auth";
import { getAccounts, getPosts, getWorkspacePostEvents } from "@/lib/data";
import { toClientPost } from "@/lib/serialize";
import { QueueBoard } from "./queue-board";

export const dynamic = "force-dynamic";

export default async function QueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const session = await requireSession();
  const [posts, events, accounts] = await Promise.all([
    getPosts(session.workspace.id),
    getWorkspacePostEvents(session.workspace.id, 120),
    getAccounts(session.workspace.id),
  ]);

  return (
    <QueueBoard
      role={session.role}
      posts={posts.map(toClientPost)}
      events={events.map((event) => ({
        id: event.id,
        postId: event.postId,
        action: event.action,
        message: event.message,
        actorName: event.actorName,
        createdAt: event.createdAt.toISOString(),
      }))}
      accounts={accounts.map((account) => ({ platform: account.platform, handle: account.handle }))}
      initialStatus={params.status ?? "all"}
    />
  );
}
