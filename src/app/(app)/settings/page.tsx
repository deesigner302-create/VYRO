import { requireSession } from "@/lib/auth";
import { getAccounts, getTasks, getTeam } from "@/lib/data";
import { SettingsWorkspace } from "./settings-workspace";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const params = await searchParams;
  const session = await requireSession();
  const [team, tasks, accounts] = await Promise.all([
    getTeam(session.workspace.id),
    getTasks(session.workspace.id),
    getAccounts(session.workspace.id),
  ]);

  return (
    <SettingsWorkspace
      initialTab={params.tab ?? "profile"}
      role={session.role}
      user={{
        name: session.user.name,
        email: session.user.email,
        jobTitle: session.user.jobTitle,
        avatarColor: session.user.avatarColor,
        settings: session.user.settings,
      }}
      workspace={{
        name: session.workspace.name,
        plan: session.workspace.plan,
        seats: session.workspace.seats,
        renewalDate: session.workspace.renewalDate,
        settings: session.workspace.settings,
      }}
      team={team.map((member) => ({
        memberId: member.memberId,
        userId: member.userId,
        name: member.name,
        email: member.email,
        role: member.role,
        status: member.status,
        jobTitle: member.jobTitle,
        avatarColor: member.avatarColor,
      }))}
      tasks={tasks.map((task) => ({
        id: task.id,
        title: task.title,
        assigneeId: task.assigneeId,
        dueDate: task.dueDate,
        status: task.status,
      }))}
      accounts={accounts.map((account) => ({
        id: account.id,
        platform: account.platform,
        handle: account.handle,
        status: account.status,
      }))}
    />
  );
}
