import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { getNotifications } from "@/lib/data";
import { NotificationCenter } from "./notification-center";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const session = await requireSession();
  const notifications = await getNotifications(session.workspace.id, 60);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">Notifications</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Publishing results, campaign updates, account issues and inbox activity. Preferences are saved to your
            profile.
          </p>
        </div>
        <Link href="/settings?tab=notifications" className="btn-secondary btn-sm">
          Notification preferences
        </Link>
      </div>

      <NotificationCenter
        notifications={notifications.map((notification) => ({
          id: notification.id,
          type: notification.type,
          title: notification.title,
          body: notification.body,
          href: notification.href,
          read: notification.read,
          createdAt: notification.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
