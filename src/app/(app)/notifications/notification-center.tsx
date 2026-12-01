"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BellOff, CalendarClock, Check, CheckCheck, Inbox, Link2, Megaphone, Send, TriangleAlert, Users } from "lucide-react";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Card, EmptyState } from "@/components/ui";
import { cn, relativeTime } from "@/lib/utils";

const ICONS = {
  publish: Send,
  failure: TriangleAlert,
  schedule: CalendarClock,
  campaign: Megaphone,
  account: Link2,
  inbox: Inbox,
  team: Users,
} as const;

type Notification = {
  id: string;
  type: keyof typeof ICONS;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
};

export function NotificationCenter({ notifications }: { notifications: Notification[] }) {
  const router = useRouter();
  const { push } = useToast();
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");

  const filtered = useMemo(
    () => notifications.filter((item) => (filter === "all" ? true : filter === "unread" ? !item.read : item.read)),
    [notifications, filter],
  );
  const unread = notifications.filter((item) => !item.read).length;

  const run = (task: () => Promise<{ ok: boolean; error?: string; message?: string }>) => {
    startTransition(async () => {
      const result = await task();
      push({ title: result.ok ? "Notifications updated" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) router.refresh();
    });
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--app-border)] p-2.5">
        <div className="flex rounded-lg border border-[var(--app-border)] p-0.5">
          {(["all", "unread", "read"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11.5px] font-medium capitalize transition",
                filter === option ? "bg-[var(--accent-soft)] text-[var(--accent-text)]" : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]",
              )}
            >
              {option}
              {option === "unread" && unread > 0 && <span className="ml-1 text-[10px] text-[var(--accent-text)]">{unread}</span>}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-[var(--text-muted)]">{filtered.length} notifications</span>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/settings?tab=notifications" className="btn-ghost btn-sm">Preferences</Link>
          <button type="button" className="btn-secondary btn-sm" disabled={pending || unread === 0} onClick={() => run(markAllNotificationsRead)}>
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        </div>
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={BellOff} title="Nothing here" description="You're all caught up in this view." />
      ) : (
        <ul className="divide-y divide-[#f4f4f8]">
          {filtered.map((notification) => {
            const Icon = ICONS[notification.type] ?? CalendarClock;
            return (
              <li key={notification.id} className={cn("flex items-start gap-3 px-3.5 py-3", !notification.read && "bg-[var(--accent-soft)]")}>
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                    notification.type === "failure"
                      ? "border-rose-200 bg-rose-50 text-rose-600"
                      : notification.type === "publish"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                        : "border-[var(--app-border)] bg-[var(--surface-soft)] text-[var(--accent-text)]",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[12.5px] font-semibold text-[var(--text-primary)]">{notification.title}</p>
                    {!notification.read && <span className="h-1.5 w-1.5 rounded-full bg-[#635bdb]" />}
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--text-muted)]">{notification.body}</p>
                  <div className="mt-1 flex items-center gap-2 text-[10.5px] text-[var(--text-faint)]">
                    <span>{relativeTime(notification.createdAt)}</span>
                    {notification.href && (
                      <Link href={notification.href} className="font-medium text-[var(--accent-text)] hover:underline">
                        Open
                      </Link>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => markNotificationRead(notification.id, !notification.read))}
                  className="btn-ghost btn-sm shrink-0 !px-1.5"
                  title={notification.read ? "Mark as unread" : "Mark as read"}
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
