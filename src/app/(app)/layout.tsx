import type { ReactNode } from "react";
import { requireSession } from "@/lib/auth";
import { ensureDemoWorkspace } from "@/lib/bootstrap";
import { getNotifications, getShellCounts, getTeam } from "@/lib/data";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  if (process.env.VYRO_PUBLIC_PREVIEW === "1" || process.env.VYRO_GUEST_DEMO === "1") await ensureDemoWorkspace();
  const session = await requireSession();
  const [counts, notifications, team] = await Promise.all([
    getShellCounts(session.workspace.id),
    getNotifications(session.workspace.id, 8),
    getTeam(session.workspace.id),
  ]);

  return (
    <AppShell
      user={{
        name: session.user.name,
        email: session.user.email,
        initials: session.user.initials,
        avatarColor: session.user.avatarColor,
        jobTitle: session.user.jobTitle,
        role: session.role,
      }}
      workspace={{
        name: session.workspace.name,
        plan: session.workspace.plan,
        seats: session.workspace.seats,
        memberCount: team.length,
        renewalDate: session.workspace.renewalDate,
      }}
      counts={counts}
      sessionFallback={session.viaFallback}
      guestAuthEnabled={process.env.VYRO_PUBLIC_PREVIEW !== "1" && process.env.VYRO_GUEST_DEMO === "1"}
      notifications={notifications.map((notification) => ({
        id: notification.id,
        title: notification.title,
        body: notification.body,
        read: notification.read,
        href: notification.href,
        createdAt: notification.createdAt.toISOString(),
      }))}
    >
      {children}
    </AppShell>
  );
}
