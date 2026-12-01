"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  CheckCheck,
  Inbox as InboxIcon,
  Loader2,
  MailOpen,
  MessageSquare,
  Search,
  Send,
  AtSign,
  MessageCircle,
} from "lucide-react";
import type { Platform } from "@/db/schema";
import { PLATFORM_META } from "@/lib/constants";
import { markAllConversationsRead, markConversation, replyToConversation } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Avatar, Badge, Card, DemoBadge, EmptyState, PlatformIcon } from "@/components/ui";
import { cn, formatTime, relativeTime } from "@/lib/utils";

type Thread = {
  id: string;
  platform: Platform;
  type: "comment" | "message" | "mention";
  participantName: string;
  participantHandle: string;
  avatarColor: string;
  preview: string;
  unread: boolean;
  archived: boolean;
  lastMessageAt: string;
};

type Message = {
  id: string;
  conversationId: string;
  authorType: "audience" | "team";
  authorName: string;
  body: string;
  createdAt: string;
};

const TYPE_ICONS = { comment: MessageCircle, message: MessageSquare, mention: AtSign } as const;

export function InboxWorkspace({ role, threads, messages }: { role: string; threads: Thread[]; messages: Message[] }) {
  const router = useRouter();
  const { push } = useToast();
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState<"all" | "comment" | "message" | "mention">("all");
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(threads.find((thread) => !thread.archived && thread.unread)?.id ?? threads[0]?.id ?? null);
  const [reply, setReply] = useState("");
  const canReply = role !== "viewer";

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return threads
      .filter((thread) => (showArchived ? thread.archived : !thread.archived))
      .filter((thread) => (type === "all" ? true : thread.type === type))
      .filter((thread) => (platform === "all" ? true : thread.platform === platform))
      .filter((thread) => (unreadOnly ? thread.unread : true))
      .filter((thread) => (term ? `${thread.participantName} ${thread.participantHandle} ${thread.preview}`.toLowerCase().includes(term) : true));
  }, [threads, type, platform, unreadOnly, search, showArchived]);

  const active = threads.find((thread) => thread.id === activeId) ?? null;
  const activeMessages = messages.filter((message) => message.conversationId === activeId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const unreadCount = threads.filter((thread) => thread.unread && !thread.archived).length;

  const openThread = (thread: Thread) => {
    setActiveId(thread.id);
    if (thread.unread) {
      startTransition(async () => {
        await markConversation(thread.id, { unread: false });
        router.refresh();
      });
    }
  };

  const sendReply = () => {
    if (!active || reply.trim().length < 2) return;
    if (!canReply) {
      push({ title: "Read-only role", description: "Viewers can't reply to conversations.", variant: "error" });
      return;
    }
    startTransition(async () => {
      const result = await replyToConversation(active.id, reply);
      push({ title: result.ok ? "Reply saved" : "Reply failed", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) {
        setReply("");
        router.refresh();
      }
    });
  };

  const patch = (thread: Thread, values: { unread?: boolean; archived?: boolean }) => {
    startTransition(async () => {
      const result = await markConversation(thread.id, values);
      push({ title: result.ok ? "Conversation updated" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <DemoBadge label="Social inbox" />
            <span className="text-[11.5px] text-[var(--text-muted)]">{unreadCount} unread conversation{unreadCount === 1 ? "" : "s"}</span>
          </div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">Social inbox</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Comments, messages and mentions in one place. Use your workspace to review conversations. Platform replies require an active connection.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary btn-sm"
          disabled={pending || !canReply}
          onClick={() =>
            startTransition(async () => {
              const result = await markAllConversationsRead();
              push({ title: result.ok ? "Inbox cleared" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
              if (result.ok) router.refresh();
            })
          }
        >
          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-[340px_1fr]">
        <Card className="flex max-h-[calc(100vh-220px)] min-h-[420px] flex-col overflow-hidden">
          <div className="space-y-2 border-b border-[var(--app-border)] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-faint)]" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations…" className="input !py-1.5 !pl-8 text-[12px]" />
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {(["all", "comment", "message", "mention"] as const).map((option) => (
                <button key={option} type="button" onClick={() => setType(option)} className={cn("chip !py-0.5 capitalize", type === option && "chip-active")}>
                  {option}
                </button>
              ))}
              <select value={platform} onChange={(event) => setPlatform(event.target.value as Platform | "all")} className="input !w-auto !px-1.5 !py-0.5 text-[10.5px]">
                <option value="all">All</option>
                {Object.entries(PLATFORM_META).map(([key, meta]) => <option key={key} value={key}>{meta.name}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <label className="flex items-center gap-1 text-[var(--text-secondary)]">
                <input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} className="h-3 w-3 rounded border-[var(--app-border)]" /> Unread
              </label>
              <label className="flex items-center gap-1 text-[var(--text-secondary)]">
                <input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} className="h-3 w-3 rounded border-[var(--app-border)]" /> Archived
              </label>
              <span className="ml-auto text-[var(--text-faint)]">{filtered.length} threads</span>
            </div>
          </div>
          <div className="scroll-thin flex-1 divide-y divide-[#f6f6fa] overflow-y-auto">
            {filtered.length === 0 && <EmptyState icon={InboxIcon} title="No conversations" description="Try a different filter or clear your search." />}
            {filtered.map((thread) => {
              const TypeIcon = TYPE_ICONS[thread.type];
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => openThread(thread)}
                  className={cn(
                    "flex w-full items-start gap-2.5 px-2.5 py-2.5 text-left transition hover:bg-[var(--surface-hover)]",
                    activeId === thread.id && "bg-[var(--accent-soft)]",
                  )}
                >
                  <span className="relative">
                    <Avatar name={thread.participantName} color={thread.avatarColor} />
                    <span className="absolute -bottom-1 -right-1 rounded-full border-2 border-white">
                      <PlatformIcon platform={thread.platform} size="xs" />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className={cn("truncate text-[12px]", thread.unread ? "font-semibold text-[var(--text-primary)]" : "font-medium text-[var(--text-primary)]")}>{thread.participantName}</span>
                      <span className="ml-auto shrink-0 text-[9.5px] text-[var(--text-faint)]">{relativeTime(thread.lastMessageAt)}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-[var(--text-faint)]">
                      <TypeIcon className="h-2.5 w-2.5" /> {thread.type} · {thread.participantHandle}
                    </span>
                    <span className={cn("mt-0.5 line-clamp-2 block text-[11px] leading-snug", thread.unread ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]")}>{thread.preview}</span>
                  </span>
                  {thread.unread && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#635bdb]" />}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="flex min-h-[420px] flex-col overflow-hidden lg:max-h-[calc(100vh-220px)]">
          {!active ? (
            <EmptyState icon={InboxIcon} title="Select a conversation" description="Choose a thread to read the full conversation and reply." />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 border-b border-[var(--app-border)] p-3">
                <button type="button" onClick={() => setActiveId(null)} className="btn-ghost btn-sm lg:hidden" aria-label="Back to list">
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <Avatar name={active.participantName} color={active.avatarColor} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{active.participantName}</p>
                  <p className="flex items-center gap-1 text-[10.5px] text-[var(--text-muted)]">
                    <PlatformIcon platform={active.platform} size="xs" muted /> {PLATFORM_META[active.platform].name} · {active.participantHandle} · {active.type}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" disabled={pending || !canReply} onClick={() => patch(active, { unread: !active.unread })} className="btn-ghost btn-sm !px-1.5" title={active.unread ? "Mark read" : "Mark unread"}>
                    <MailOpen className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" disabled={pending || !canReply} onClick={() => patch(active, { archived: !active.archived })} className="btn-ghost btn-sm !px-1.5" title={active.archived ? "Restore" : "Archive"}>
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="scroll-thin flex-1 space-y-3 overflow-y-auto bg-[var(--surface-soft)] p-3.5">
                {activeMessages.map((message) => (
                  <div key={message.id} className={cn("flex", message.authorType === "team" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-[12px] leading-relaxed shadow-sm", message.authorType === "team" ? "bg-[#635bdb] text-white" : "border border-[var(--app-border)] bg-[var(--surface)] text-[var(--text-primary)]")}>
                      <p className={cn("mb-0.5 text-[10px] font-medium", message.authorType === "team" ? "text-white/70" : "text-[var(--text-faint)]")}>
                        {message.authorName} · {formatTime(message.createdAt)}
                      </p>
                      <p className="whitespace-pre-line">{message.body}</p>
                    </div>
                  </div>
                ))}
                {activeMessages.length === 0 && <p className="text-center text-[11.5px] text-[var(--text-muted)]">No messages in this thread yet.</p>}
                <div className="flex items-center gap-1.5 rounded-lg border border-dashed border-[var(--app-border)] bg-[var(--surface)]/60 px-2 py-1.5 text-[10px] text-[var(--text-faint)]">
                  <Badge tone="warning">Local only</Badge> Replies stay in VYRO. Sending to a social platform requires a configured
                  {` ${PLATFORM_META[active.platform].name} `}integration.
                </div>
              </div>
              <div className="border-t border-[var(--app-border)] p-2.5">
                <div className="flex items-end gap-2">
                  <textarea
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    rows={2}
                    placeholder={canReply ? "Write a reply…" : "Your role can't reply to conversations"}
                    disabled={!canReply || pending}
                    className="input resize-none text-[12px]"
                  />
                  <button type="button" onClick={sendReply} disabled={pending || !canReply || reply.trim().length < 2} className="btn-primary btn-sm h-[38px]">
                    {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Send
                  </button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
