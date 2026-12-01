"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  Check,
  CreditCard,
  Loader2,
  LogOut,
  Palette,
  Plus,
  Shield,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import type { MemberRole, Platform, UserSettings, WorkspaceSettings } from "@/db/schema";
import { ROLES, PLATFORM_META } from "@/lib/constants";
import {
  changePassword,
  createTask,
  inviteMember,
  removeMember,
  saveAppearance,
  saveNotificationPrefs,
  saveProfile,
  saveWorkspace,
  setTaskStatus,
  signOutEverywhere,
  updateMemberRole,
  updateWorkspacePlan,
} from "@/lib/actions";
import { useToast } from "@/components/toast";
import { Avatar, Badge, Card, CardHeader, PlatformIcon } from "@/components/ui";
import { cn, formatDate, formatNumber } from "@/lib/utils";

type TeamMember = {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
  status: string;
  jobTitle: string;
  avatarColor: string;
};

const TABS = [
  { key: "profile", label: "Profile", icon: UserCog },
  { key: "workspace", label: "Workspace", icon: Building2 },
  { key: "team", label: "Team & roles", icon: Users },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "accounts", label: "Connected accounts", icon: Shield },
  { key: "billing", label: "Billing", icon: CreditCard },
  { key: "security", label: "Security", icon: Shield },
  { key: "appearance", label: "Appearance", icon: Palette },
] as const;

export function SettingsWorkspace({
  initialTab,
  role,
  user,
  workspace,
  team,
  tasks,
  accounts,
}: {
  initialTab: string;
  role: MemberRole;
  user: { name: string; email: string; jobTitle: string; avatarColor: string; settings: UserSettings };
  workspace: { name: string; plan: string; seats: number; renewalDate: string | null; settings: WorkspaceSettings };
  team: TeamMember[];
  tasks: { id: string; title: string; assigneeId: string | null; dueDate: string | null; status: "todo" | "doing" | "done" }[];
  accounts: { id: string; platform: Platform; handle: string; status: string }[];
}) {
  const router = useRouter();
  const { push } = useToast();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<string>(TABS.some((item) => item.key === initialTab) ? initialTab : "profile");
  const canAdmin = role === "owner" || role === "admin";
  const isOwner = role === "owner";

  const [profile, setProfile] = useState({ name: user.name, email: user.email, jobTitle: user.jobTitle, avatarColor: user.avatarColor });
  const [ws, setWs] = useState({
    name: workspace.name,
    timezone: workspace.settings?.timezone ?? "Europe/London",
    weekStart: workspace.settings?.weekStart ?? "monday",
    approvalRequired: workspace.settings?.approvalRequired ?? true,
    brandColor: workspace.settings?.brandColor ?? "#635BDB",
  });
  const [prefs, setPrefs] = useState<UserSettings>(user.settings);
  const [appearance, setAppearance] = useState({ theme: user.settings.theme, density: user.settings.density });
  const [invite, setInvite] = useState({ name: "", email: "", role: "editor" as MemberRole });
  const [task, setTask] = useState({ title: "", assigneeId: user.name ? "" : "", dueDate: "" });
  const [password, setPassword] = useState({ current: "", next: "" });

  const run = (task: () => Promise<{ ok: boolean; error?: string; message?: string }>, after?: () => void) => {
    startTransition(async () => {
      const result = await task();
      push({ title: result.ok ? "Saved" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
      if (result.ok) {
        after?.();
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">Settings</h1>
        <p className="mt-1 text-[13px] text-[#858797]">
          Profile, workspace, team permissions, notifications and billing. Every change is stored in the database and
          enforced by role on the server.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[210px_1fr]">
        <Card className="h-fit p-2">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn("nav-item w-full !py-1.5 text-[12px]", tab === item.key && "nav-item-active")}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </Card>

        <div className="space-y-4">
          {tab === "profile" && (
            <Card>
              <CardHeader title="Personal profile" subtitle="Shown in activity feeds, approvals and comments." />
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                <div className="sm:col-span-2 flex items-center gap-3">
                  <Avatar name={profile.name} color={profile.avatarColor} size="lg" />
                  <div>
                    <p className="text-[13px] font-semibold">{profile.name || "Your name"}</p>
                    <p className="text-[11px] text-[#858797]">{profile.jobTitle}</p>
                  </div>
                  <Badge tone="violet" className="ml-auto capitalize">{role}</Badge>
                </div>
                <div>
                  <label className="label" htmlFor="profile-name">Full name</label>
                  <input id="profile-name" className="input" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="profile-email">Email</label>
                  <input id="profile-email" type="email" className="input" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="profile-title">Job title</label>
                  <input id="profile-title" className="input" value={profile.jobTitle} onChange={(event) => setProfile({ ...profile, jobTitle: event.target.value })} />
                </div>
                <div>
                  <span className="label">Avatar colour</span>
                  <div className="flex flex-wrap gap-1.5">
                    {["#635BDB", "#0E9F8F", "#F59E0B", "#EC4899", "#3B82F6", "#8B5CF6"].map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setProfile({ ...profile, avatarColor: color })}
                        className={cn("h-7 w-7 rounded-full border-2", profile.avatarColor === color ? "border-[#20212b]" : "border-transparent")}
                        style={{ background: color }}
                        aria-label={`Use ${color}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button type="button" className="btn-primary btn-sm" disabled={pending} onClick={() => run(() => saveProfile(profile))}>
                    {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Save profile
                  </button>
                </div>
              </div>
            </Card>
          )}

          {tab === "workspace" && (
            <Card>
              <CardHeader title="Workspace settings" subtitle="Timezone, calendar start day and approval workflow." action={<Badge tone={canAdmin ? "success" : "warning"}>{canAdmin ? "You can edit" : "Admin only"}</Badge>} />
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                <div>
                  <label className="label" htmlFor="ws-name">Workspace name</label>
                  <input id="ws-name" className="input" value={ws.name} disabled={!canAdmin} onChange={(event) => setWs({ ...ws, name: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="ws-timezone">Timezone</label>
                  <select id="ws-timezone" className="input" value={ws.timezone} disabled={!canAdmin} onChange={(event) => setWs({ ...ws, timezone: event.target.value })}>
                    {["Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles", "Asia/Singapore", "Australia/Sydney"].map((zone) => (
                      <option key={zone}>{zone}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="label">Week starts on</span>
                  <div className="flex gap-1.5">
                    {(["monday", "sunday"] as const).map((option) => (
                      <button key={option} type="button" disabled={!canAdmin} onClick={() => setWs({ ...ws, weekStart: option })} className={cn("chip capitalize", ws.weekStart === option && "chip-active")}>
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="label">Brand colour</span>
                  <input type="color" className="input !py-1" value={ws.brandColor} disabled={!canAdmin} onChange={(event) => setWs({ ...ws, brandColor: event.target.value })} aria-label="Brand colour" />
                </div>
                <label className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-[#e9e9f0] p-3">
                  <input type="checkbox" className="mt-0.5 h-3.5 w-3.5 rounded border-[#dcdce7]" checked={ws.approvalRequired} disabled={!canAdmin} onChange={(event) => setWs({ ...ws, approvalRequired: event.target.checked })} />
                  <span>
                    <span className="block text-[12px] font-medium">Require approval before scheduling</span>
                    <span className="block text-[10.5px] text-[#858797]">Editors send content to review; admins and owners approve. Enforced on the server.</span>
                  </span>
                </label>
                <div className="sm:col-span-2 flex justify-end">
                  <button type="button" className="btn-primary btn-sm" disabled={pending || !canAdmin} onClick={() => run(() => saveWorkspace(ws))}>
                    Save workspace
                  </button>
                </div>
              </div>
            </Card>
          )}

          {tab === "team" && (
            <>
              <Card>
                <CardHeader title="Team members" subtitle={`${team.length} of ${workspace.seats} seats used`} action={<Badge tone={isOwner ? "success" : "neutral"}>{isOwner ? "Owner controls" : "Owner required for role changes"}</Badge>} />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left">
                    <thead className="table-head">
                      <tr>
                        <th className="px-4 py-2">Member</th>
                        <th className="px-4 py-2">Role</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f4f4f8]">
                      {team.map((member) => (
                        <tr key={member.memberId}>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <Avatar name={member.name} color={member.avatarColor} size="sm" />
                              <div>
                                <p className="text-[12px] font-medium">{member.name}</p>
                                <p className="text-[10px] text-[#858797]">{member.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <select
                              aria-label={`Role for ${member.name}`}
                              className="input !w-auto !px-2 !py-1 text-[11px]"
                              value={member.role}
                              disabled={!isOwner || pending}
                              onChange={(event) => run(() => updateMemberRole(member.memberId, event.target.value as MemberRole))}
                            >
                              {ROLES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={cn("badge", member.status === "active" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700")}>
                              {member.status}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button type="button" className="btn-ghost btn-sm text-rose-600" disabled={!isOwner || pending} onClick={() => run(() => removeMember(member.memberId))} title="Remove member">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-[#f4f4f8] p-4 sm:p-5">
                  <h3 className="text-[12.5px] font-semibold">Invite a teammate</h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_140px_auto]">
                    <input className="input" placeholder="Full name" aria-label="Invitee name" value={invite.name} onChange={(event) => setInvite({ ...invite, name: event.target.value })} />
                    <input className="input" placeholder="email@studio.com" aria-label="Invitee email" value={invite.email} onChange={(event) => setInvite({ ...invite, email: event.target.value })} />
                    <select className="input" value={invite.role} onChange={(event) => setInvite({ ...invite, role: event.target.value as MemberRole })} aria-label="Invitee role">
                      {ROLES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      disabled={pending || !canAdmin}
                      onClick={() =>
                        run(() => inviteMember(invite), () => setInvite({ name: "", email: "", role: "editor" }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Invite
                    </button>
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-[#a2a4b3]">Invited members can sign in with the demo password “vyro-demo”.</p>
                </div>
              </Card>

              <div className="grid gap-3 lg:grid-cols-2">
                <Card>
                  <CardHeader title="Roles & permissions" subtitle="Enforced in every server action." />
                  <ul className="space-y-2 p-4 sm:p-5">
                    {ROLES.map((option) => (
                      <li key={option.value} className="rounded-lg border border-[#e9e9f0] p-2.5">
                        <p className="text-[11.5px] font-semibold">{option.label}</p>
                        <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#858797]">{option.description}</p>
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card>
                  <CardHeader title="Content tasks" subtitle="Assign work across the team." />
                  <div className="space-y-2 p-4 sm:p-5">
                    <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                      <input className="input" placeholder="Task title" aria-label="Task title" value={task.title} onChange={(event) => setTask({ ...task, title: event.target.value })} />
                      <button type="button" className="btn-secondary btn-sm" disabled={pending} onClick={() => run(() => createTask(task), () => setTask({ title: "", assigneeId: "", dueDate: "" }))}>
                        <Plus className="h-3.5 w-3.5" /> Assign
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select className="input" value={task.assigneeId} onChange={(event) => setTask({ ...task, assigneeId: event.target.value })} aria-label="Assignee">
                        <option value="">Unassigned</option>
                        {team.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
                      </select>
                      <input type="date" className="input" value={task.dueDate} onChange={(event) => setTask({ ...task, dueDate: event.target.value })} aria-label="Due date" />
                    </div>
                    <ul className="space-y-1.5">
                      {tasks.map((item) => (
                        <li key={item.id} className="flex items-center gap-2 rounded-lg border border-[#e9e9f0] p-2">
                          <button
                            type="button"
                            onClick={() => run(() => setTaskStatus(item.id, item.status === "done" ? "todo" : "done"))}
                            className={cn("flex h-4 w-4 items-center justify-center rounded border", item.status === "done" ? "border-emerald-500 bg-emerald-500 text-white" : "border-[#dcdce7]")}
                            aria-label={item.status === "done" ? "Mark task as to do" : "Mark task done"}
                          >
                            {item.status === "done" && <Check className="h-3 w-3" />}
                          </button>
                          <span className={cn("min-w-0 flex-1 truncate text-[11px]", item.status === "done" && "text-[#a2a4b3] line-through")}>{item.title}</span>
                          <span className="text-[10px] text-[#a2a4b3]">{item.dueDate ? formatDate(item.dueDate, { month: "short", day: "numeric" }) : "No due date"}</span>
                        </li>
                      ))}
                      {tasks.length === 0 && <li className="text-[11px] text-[#858797]">No tasks assigned yet.</li>}
                    </ul>
                  </div>
                </Card>
              </div>
            </>
          )}

          {tab === "notifications" && (
            <Card>
              <CardHeader title="Notification preferences" subtitle="Choose what VYRO sends you." />
              <div className="divide-y divide-[#f4f4f8] p-4 sm:p-5">
                {[
                  { key: "pushPublish", label: "Successful publishing", hint: "When a scheduled post is published." },
                  { key: "pushFailed", label: "Failed publishing", hint: "When a publish attempt needs attention." },
                  { key: "pushInbox", label: "New inbox activity", hint: "New comments, messages and mentions." },
                  { key: "emailDigest", label: "Weekly email digest", hint: "A Monday summary of performance." },
                  { key: "weeklyReport", label: "Weekly report ready", hint: "When an automated report is generated." },
                ].map((item) => (
                  <label key={item.key} className="flex items-start gap-2.5 py-2.5">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-3.5 w-3.5 rounded border-[#dcdce7]"
                      checked={Boolean(prefs[item.key as keyof UserSettings])}
                      onChange={(event) => setPrefs({ ...prefs, [item.key]: event.target.checked })}
                    />
                    <span>
                      <span className="block text-[12px] font-medium">{item.label}</span>
                      <span className="block text-[10.5px] text-[#858797]">{item.hint}</span>
                    </span>
                  </label>
                ))}
                <div className="flex justify-end pt-3">
                  <button type="button" className="btn-primary btn-sm" disabled={pending} onClick={() => run(() => saveNotificationPrefs({ pushPublish: prefs.pushPublish, pushFailed: prefs.pushFailed, pushInbox: prefs.pushInbox, emailDigest: prefs.emailDigest, weeklyReport: prefs.weeklyReport }))}>
                    Save preferences
                  </button>
                </div>
              </div>
            </Card>
          )}

          {tab === "accounts" && (
            <Card>
              <CardHeader title="Connected accounts" subtitle="Demo connections in this workspace." action={<Link href="/integrations" className="btn-secondary btn-sm">Open integrations</Link>} />
              <ul className="divide-y divide-[#f4f4f8] p-2 sm:p-3">
                {accounts.map((account) => (
                  <li key={account.id} className="flex items-center gap-2.5 px-2 py-2.5">
                    <PlatformIcon platform={account.platform} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-medium">{PLATFORM_META[account.platform].name}</p>
                      <p className="text-[10.5px] text-[#858797]">{account.handle}</p>
                    </div>
                    <span className={cn("badge", account.status === "disconnected" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-[#e0daff] bg-[#f4f2ff] text-[#6a5fe0]")}>
                      {account.status}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {tab === "billing" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHeader title="Subscription" subtitle="Demo billing — no payment method is stored." />
                <div className="space-y-3 p-4 sm:p-5">
                  <div className="rounded-xl border border-[#e0daff] bg-[#f7f5ff] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6a5fe0]">{workspace.plan} plan</p>
                    <p className="mt-1 text-[22px] font-semibold">${workspace.plan === "Growth" ? 149 : workspace.plan === "Studio" ? 79 : 39}<span className="text-[12px] font-normal text-[#858797]"> /month</span></p>
                    <p className="text-[11px] text-[#858797]">Renews {formatDate(workspace.renewalDate)} · {formatNumber(workspace.seats)} seats</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["Starter", "Studio", "Growth"].map((plan) => (
                      <button
                        key={plan}
                        type="button"
                        className={cn("chip", workspace.plan === plan && "chip-active")}
                        disabled={!isOwner || pending}
                        onClick={() => run(() => updateWorkspacePlan(plan))}
                      >
                        {plan}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-[#a2a4b3]">
                    Changing plans updates the workspace record. Payment processing is intentionally disabled in this
                    demonstration environment. Only owners can change plans.
                  </p>
                </div>
              </Card>
              <Card>
                <CardHeader title="Invoice history" subtitle="Sample invoices for this demo workspace." />
                <ul className="divide-y divide-[#f4f4f8] p-2 sm:p-3">
                  {[0, 1, 2].map((index) => (
                    <li key={index} className="flex items-center justify-between px-2 py-2.5 text-[11.5px]">
                      <div>
                        <p className="font-medium">INV-{20260 + index}-04{index}</p>
                        <p className="text-[10px] text-[#858797]">{formatDate(new Date(Date.now() - (index + 1) * 30 * 86400000))}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${workspace.plan === "Growth" ? 149 : workspace.plan === "Studio" ? 79 : 39}.00</p>
                        <Badge tone="success">Demo paid</Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}

          {tab === "security" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHeader title="Change password" subtitle="At least 8 characters." />
                <div className="space-y-3 p-4 sm:p-5">
                  <div>
                    <label className="label" htmlFor="current-password">Current password</label>
                    <input id="current-password" type="password" className="input" value={password.current} onChange={(event) => setPassword({ ...password, current: event.target.value })} />
                  </div>
                  <div>
                    <label className="label" htmlFor="next-password">New password</label>
                    <input id="next-password" type="password" className="input" value={password.next} onChange={(event) => setPassword({ ...password, next: event.target.value })} />
                  </div>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    disabled={pending}
                    onClick={() =>
                      run(() => changePassword(password.current, password.next), () => setPassword({ current: "", next: "" }))
                    }
                  >
                    Update password
                  </button>
                  <p className="text-[10.5px] text-[#a2a4b3]">Demo password: vyro-demo. Changing it persists for this workspace login.</p>
                </div>
              </Card>
              <Card>
                <CardHeader title="Sessions" subtitle="This demo uses a signed server-side session cookie." />
                <div className="space-y-3 p-4 sm:p-5">
                  <div className="rounded-xl border border-[#e9e9f0] p-3 text-[11.5px]">
                    <p className="font-medium">Current session</p>
                    <p className="mt-0.5 text-[#858797]">{user.email} · {role} access · expires in 14 days</p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await signOutEverywhere();
                        push({ title: result.ok ? "Sessions revoked" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
                        if (result.ok) router.push("/login");
                      })
                    }
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign out everywhere
                  </button>
                  <p className="text-[10.5px] leading-relaxed text-[#a2a4b3]">
                    Revoking sessions signs you out on every device, including this one. You will be redirected to the
                    sign-in page.
                  </p>
                </div>
              </Card>
            </div>
          )}

          {tab === "appearance" && (
            <Card>
              <CardHeader title="Appearance" subtitle="Choose how VYRO looks for you." />
              <div className="space-y-4 p-4 sm:p-5">
                <div>
                  <span className="label">Theme</span>
                  <div className="flex gap-2">
                    {(["light", "dim"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setAppearance({ ...appearance, theme: option })}
                        className={cn("rounded-xl border p-2.5 text-left", appearance.theme === option ? "border-[#d9d1ff] bg-[#faf9ff]" : "border-[#e9e9f0]")}
                      >
                        <span className={cn("mb-1.5 block h-10 w-24 rounded-md border", option === "light" ? "border-[#e9e9f0] bg-white" : "border-[#2b2b3a] bg-[#20212b]")} />
                        <span className="text-[11.5px] font-medium capitalize">{option}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="label">Density</span>
                  <div className="flex gap-1.5">
                    {(["comfortable", "compact"] as const).map((option) => (
                      <button key={option} type="button" onClick={() => setAppearance({ ...appearance, density: option })} className={cn("chip capitalize", appearance.density === option && "chip-active")}>
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await saveAppearance(appearance);
                      document.documentElement.dataset.theme = appearance.theme;
                      document.documentElement.dataset.density = appearance.density;
                      push({ title: result.ok ? "Appearance saved" : "Action blocked", description: result.message ?? result.error, variant: result.ok ? "success" : "error" });
                      if (result.ok) router.refresh();
                    })
                  }
                >
                  Save appearance
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
