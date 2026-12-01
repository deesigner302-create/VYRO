import { requireSession } from "@/lib/auth";
import { getInbox } from "@/lib/data";
import { InboxWorkspace } from "./inbox-workspace";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const session = await requireSession();
  const { threads, messages } = await getInbox(session.workspace.id);

  return (
    <InboxWorkspace
      role={session.role}
      threads={threads.map((thread) => ({
        id: thread.id,
        platform: thread.platform,
        type: thread.type,
        participantName: thread.participantName,
        participantHandle: thread.participantHandle,
        avatarColor: thread.avatarColor,
        preview: thread.preview,
        unread: thread.unread,
        archived: thread.archived,
        lastMessageAt: thread.lastMessageAt.toISOString(),
      }))}
      messages={messages.map((message) => ({
        id: message.id,
        conversationId: message.conversationId,
        authorType: message.authorType,
        authorName: message.authorName,
        body: message.body,
        createdAt: message.createdAt.toISOString(),
      }))}
    />
  );
}
