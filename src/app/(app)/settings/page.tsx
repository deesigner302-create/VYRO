import { requireSession } from "@/lib/auth";
import { getAccounts, getTasks, getTeam } from "@/lib/data";
import { SettingsWorkspace } from "./settings-workspace";
import { eq, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { billingSubscriptions } from "@/db/schema";
import { paddleSettings } from "@/lib/paddle";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const params = await searchParams;
  const session = await requireSession();
  const [team, tasks, accounts] = await Promise.all([
    getTeam(session.workspace.id),
    getTasks(session.workspace.id),
    getAccounts(session.workspace.id),
  ]);

  // Billing was introduced after the original VYRO database. Render no longer runs
  // interactive db:push during build, so this table may not yet exist in Neon.
  // Keep Profile, Team, Appearance, etc. available until an audited migration runs.
  let billing: typeof billingSubscriptions.$inferSelect | undefined;
  let billingSchemaReady = false;
  const tableCheck = await db.execute(sql`SELECT to_regclass('public.billing_subscriptions')::text AS table_name`);
  billingSchemaReady = Boolean(tableCheck.rows[0]?.table_name);
  if (billingSchemaReady) {
    [billing] = await db
      .select()
      .from(billingSubscriptions)
      .where(eq(billingSubscriptions.workspaceId, session.workspace.id))
      .orderBy(desc(billingSubscriptions.updatedAt))
      .limit(1);
  }
  const paddle = paddleSettings();
  return (
    <SettingsWorkspace
      initialTab={params.tab ?? "profile"}
      billingSnapshot={{
        schemaReady: billingSchemaReady,
        plan: billing && ["active", "trialing"].includes(billing.status) ? billing.plan : "Free",
        status: billing?.status ?? null,
        periodEnd: billing?.periodEnd?.toISOString() ?? null,
        sandbox: paddle.environment !== "live",
        configured: billingSchemaReady && Boolean(paddle.apiKey && (paddle.priceIds.Pro || paddle.priceIds.Agency)),
        proAvailable: Boolean(paddle.priceIds.Pro),
        agencyAvailable: Boolean(paddle.priceIds.Agency),
      }}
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
