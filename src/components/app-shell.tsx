"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "./theme-toggle";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  Calendar,
  ChartLine,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Images,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Plug,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  Sparkles,
  Target,
  Users,
  X,
  FileText,
} from "lucide-react";
import { NAV_SECTIONS, RANGE_OPTIONS } from "@/lib/constants";
import { cn, formatDate, relativeTime, toISODate } from "@/lib/utils";
import { logoutAction } from "@/app/login/actions";
import { Avatar } from "./ui";

const ICONS: Record<string, typeof LayoutDashboard> = {
  "layout-dashboard": LayoutDashboard,
  "chart-line": ChartLine,
  "share-2": Share2,
  calendar: Calendar,
  send: Send,
  images: Images,
  target: Target,
  inbox: Inbox,
  users: Users,
  "file-text": FileText,
  plug: Plug,
  settings: Settings,
  "life-buoy": LifeBuoy,
};

export type ShellUser = {
  name: string;
  email: string;
  initials: string;
  avatarColor: string;
  role: string;
  jobTitle: string;
};

export type ShellNotification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  href: string | null;
  createdAt: string;
};

export function AppShell({
  user,
  workspace,
  counts,
  notifications,
  sessionFallback = false,
  guestAuthEnabled = false,
  children,
}: {
  user: ShellUser;
  workspace: { name: string; plan: string; seats: number; memberCount: number; renewalDate: string | null };
  counts: { unreadNotifications: number; unreadThreads: number; scheduledPosts: number };
  notifications: ShellNotification[];
  sessionFallback?: boolean;
  guestAuthEnabled?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("vyro-sidebar") === "collapsed");
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      window.localStorage.setItem("vyro-sidebar", prev ? "expanded" : "collapsed");
      return !prev;
    });
  };

  return (
    <div className={cn("min-h-screen bg-[var(--app-bg)] transition-[padding] duration-200", collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]")}>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-[var(--app-border)] bg-[var(--surface)] lg:flex",
          collapsed ? "w-[76px]" : "w-[264px]",
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggle={toggleCollapsed}
          pathname={pathname}
          unreadThreads={counts.unreadThreads}
          workspace={workspace}
          user={user}
        />
        {collapsed && (
          <button
            type="button"
            onClick={toggleCollapsed}
            className="absolute -right-3 top-[18px] z-50 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--app-border)] bg-[var(--surface)] text-[var(--text-secondary)] shadow-sm transition hover:bg-[var(--surface-hover)]"
            aria-label="Expand sidebar"
            title="Expand sidebar"
            aria-expanded={false}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-[#20212b]/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-[var(--app-border)] bg-[var(--surface)]">
            <SidebarContent
              collapsed={false}
              onToggle={() => setMobileOpen(false)}
              pathname={pathname}
              unreadThreads={counts.unreadThreads}
              workspace={workspace}
              user={user}
              mobile
            />
          </div>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-[var(--app-border)] bg-[var(--surface-veil)] backdrop-blur-md">
        <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6">
          <button
            type="button"
            className="btn-ghost btn-sm -ml-1 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>

          <GlobalSearch />

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle compact />
            <RangePicker />
            <Link href="/studio" className="btn-primary btn-sm hidden sm:inline-flex">
              <Plus className="h-3.5 w-3.5" />
              Create
            </Link>
            <NotificationBell notifications={notifications} unread={counts.unreadNotifications} />
            <Link href="/help" className="btn-ghost btn-sm hidden sm:inline-flex" aria-label="Help and support">
              <CircleHelp className="h-4.5 w-4.5" />
            </Link>
            <ProfileMenu user={user} workspace={workspace} memberCount={workspace.memberCount} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {sessionFallback && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[11.5px] text-amber-800">
            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">Public access</span>
            <span>{guestAuthEnabled ? "You are browsing the public workspace. Sign in to access your private content and save changes." : "Sign in to create content and manage your workspace."}</span>
            {guestAuthEnabled && (
              <span className="ml-auto flex items-center gap-3"><Link href="/login" className="font-semibold underline underline-offset-2">Sign in</Link><Link href="/register" className="font-semibold underline underline-offset-2">Create account</Link></span>
            )}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

function SidebarContent({
  collapsed,
  onToggle,
  pathname,
  unreadThreads,
  workspace,
  user,
  mobile,
}: {
  collapsed: boolean;
  onToggle: () => void;
  pathname: string;
  unreadThreads: number;
  workspace: { name: string; plan: string; seats: number; memberCount: number; renewalDate: string | null };
  user: ShellUser;
  mobile?: boolean;
}) {
  return (
    <>
      <div className={cn("flex h-16 items-center gap-2.5 border-b border-[var(--app-border)] px-4", collapsed && "justify-center px-2")}>
        <Link href="/overview" className="flex items-center gap-2.5">
          <Image src="/brand/vyro-mark.png" alt="VYRO" width={40} height={40} className="vyro-logo h-10 w-10 shrink-0 object-contain" priority />
          {!collapsed && (
            <span className="flex flex-col leading-none">
              <span className="text-[16px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">VYRO</span>
              <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--text-faint)]">Social workspace</span>
            </span>
          )}
        </Link>
        {!mobile && !collapsed && (
          <button type="button" onClick={onToggle} className="btn-ghost ml-auto !px-1.5 !py-1.5" aria-label="Collapse sidebar">
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        {mobile && (
          <button type="button" onClick={onToggle} className="btn-ghost ml-auto !px-1.5 !py-1.5" aria-label="Close sidebar">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className={cn("px-3 pt-3", collapsed && "px-2")}>
        <Link
          href="/studio"
          className={cn("btn-primary w-full", collapsed && "!px-0")}
          title="Create content"
        >
          <Plus className="h-4 w-4" />
          {!collapsed && "Create content"}
        </Link>
      </div>

      <nav className={cn("scroll-thin flex-1 space-y-4 overflow-y-auto px-2.5 py-4", collapsed && "px-2")}>
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-faint)]">{section.label}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = ICONS[item.icon] ?? LayoutDashboard;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const badge = item.href === "/inbox" && unreadThreads > 0 ? unreadThreads : null;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn("nav-item", active && "nav-item-active", collapsed && "justify-center px-0")}
                      title={item.label}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-[var(--accent-text)]" : "text-[var(--text-faint)]")} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {!collapsed && badge && (
                        <span className="ml-auto rounded-full bg-[#635bdb] px-1.5 py-0.5 text-[10px] font-semibold text-white">{badge}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn("border-t border-[var(--app-border)] p-3", collapsed && "px-2")}>
        {!collapsed ? (
          <div className="rounded-xl border border-[var(--app-border)] bg-[var(--surface-soft)] p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-text)]">
                <Sparkles className="h-3.5 w-3.5" /> {workspace.plan} plan
              </span>
              <Link href="/settings?tab=billing" className="text-[11px] font-medium text-[var(--accent-text)] hover:underline">
                Manage
              </Link>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--text-muted)]">
              {workspace.memberCount} of {workspace.seats} seats used · renews {formatDate(workspace.renewalDate, { month: "short", day: "numeric" })}
            </p>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]">
              <div
                className="h-full rounded-full bg-[#635bdb]"
                style={{ width: `${Math.min(100, (workspace.memberCount / workspace.seats) * 100)}%` }}
              />
            </div>
          </div>
        ) : null}
        <Link
          href="/settings"
          className={cn("mt-2 flex items-center gap-2.5 rounded-xl p-2 transition hover:bg-[var(--surface-hover)]", collapsed && "justify-center")}
        >
          <Avatar name={user.name} color={user.avatarColor} />
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-semibold text-[var(--text-primary)]">{user.name}</span>
              <span className="block truncate text-[11px] capitalize text-[var(--text-muted)]">
                {user.role} · {workspace.name}
              </span>
            </span>
          )}
          {!collapsed && <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-faint)]" />}
        </Link>
      </div>
    </>
  );
}

function GlobalSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) router.push(`/search?q=${encodeURIComponent(value.trim())}`);
      }}
      className="relative w-full max-w-[380px]"
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-faint)]" />
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search posts, media, campaigns…"
        aria-label="Global search"
        className="input !py-2 !pl-9 !pr-14 text-[13px]"
      />
      <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-[var(--app-border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-faint)] sm:block">
        ⏎
      </span>
    </form>
  );
}

function RangePicker() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const today = toISODate(new Date());
  const range = searchParams.get("range") ?? "30d";
  const [open, setOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState(() => {
    const start = new Date();
    start.setDate(start.getDate() - 29);
    return toISODate(start);
  });
  const [customTo, setCustomTo] = useState(today);

  const navigate = (params: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(params).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    router.push(`${pathname}?${next.toString()}`);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="btn-secondary btn-sm !px-2.5"
        aria-expanded={open}
        aria-label="Select date range"
      >
        <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        <span className="hidden sm:inline">{RANGE_OPTIONS.find((option) => option.value === range)?.label ?? "30 days"}</span>
        <span className="sm:hidden">{range === "custom" ? "Custom" : range.replace("d", "d")}</span>
        <ChevronDown className="h-3 w-3 text-[var(--text-faint)]" />
      </button>
      {open && (
        <>
          <button type="button" className="fixed inset-0 z-10 cursor-default" aria-hidden onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-[calc(100%+6px)] z-20 w-[254px] rounded-xl border border-[var(--app-border)] bg-[var(--surface)] p-2 shadow-[0_18px_45px_-20px_rgba(32,33,43,0.4)]">
            {RANGE_OPTIONS.filter((option) => option.value !== "custom").map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  navigate({ range: option.value, from: null, to: null });
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] transition",
                  range === option.value ? "bg-[var(--accent-soft)] font-medium text-[var(--accent-text)]" : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]",
                )}
              >
                {option.label}
                {range === option.value && <span className="h-1.5 w-1.5 rounded-full bg-[#635bdb]" />}
              </button>
            ))}
            <div className="mt-2 border-t border-[var(--app-border)] pt-2">
              <p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">Custom range</p>
              <div className="flex gap-1.5 px-1.5">
                <input
                  type="date"
                  value={customFrom}
                  max={customTo || today}
                  onChange={(event) => setCustomFrom(event.target.value)}
                  className="input !px-2 !py-1.5 text-[11.5px]"
                  aria-label="Custom range start"
                />
                <input
                  type="date"
                  value={customTo}
                  min={customFrom}
                  max={today}
                  onChange={(event) => setCustomTo(event.target.value)}
                  className="input !px-2 !py-1.5 text-[11.5px]"
                  aria-label="Custom range end"
                />
              </div>
              <button
                type="button"
                className="btn-primary btn-sm mt-2 w-full"
                onClick={() => {
                  if (!customFrom || !customTo) return;
                  navigate({ range: "custom", from: customFrom, to: customTo });
                  setOpen(false);
                }}
              >
                Apply range
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function NotificationBell({ notifications, unread }: { notifications: ShellNotification[]; unread: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="btn-ghost btn-sm relative !px-2"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-4.5 w-4.5" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#635bdb] px-1 text-[9px] font-semibold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-[320px] max-w-[calc(100vw-24px)] rounded-xl border border-[var(--app-border)] bg-[var(--surface)] shadow-[0_20px_50px_-24px_rgba(32,33,43,0.45)]">
          <div className="flex items-center justify-between border-b border-[var(--app-border)] px-3.5 py-2.5">
            <p className="text-[12.5px] font-semibold">Notifications</p>
            <span className="text-[11px] text-[var(--text-muted)]">{unread} unread</span>
          </div>
          <ul className="max-h-[300px] overflow-y-auto">
            {notifications.slice(0, 5).map((notification) => (
              <li key={notification.id} className="border-b border-[var(--app-border)] last:border-0">
                <Link
                  href={notification.href ?? "/notifications"}
                  onClick={() => setOpen(false)}
                  className="block px-3.5 py-2.5 transition hover:bg-[var(--surface-hover)]"
                >
                  <div className="flex items-start gap-2">
                    <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", notification.read ? "bg-[var(--app-border)]" : "bg-[#635bdb]")} />
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-[var(--text-primary)]">{notification.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--text-muted)]">{notification.body}</p>
                      <p className="mt-1 text-[10.5px] text-[var(--text-faint)]">{relativeTime(notification.createdAt)}</p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t border-[var(--app-border)] p-2">
            <Link href="/notifications" onClick={() => setOpen(false)} className="btn-secondary btn-sm w-full">
              View notification center
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileMenu({
  user,
  workspace,
  memberCount,
}: {
  user: ShellUser;
  workspace: { name: string; plan: string; seats: number };
  memberCount: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-xl p-1 transition hover:bg-[var(--surface-hover)]"
        aria-label="Open profile menu"
        aria-expanded={open}
      >
        <Avatar name={user.name} color={user.avatarColor} />
        <ChevronDown className="hidden h-3.5 w-3.5 text-[var(--text-faint)] sm:block" />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-[260px] rounded-xl border border-[var(--app-border)] bg-[var(--surface)] p-1.5 shadow-[0_20px_50px_-24px_rgba(32,33,43,0.45)]">
          <div className="rounded-lg bg-[var(--surface-soft)] px-3 py-2.5">
            <p className="text-[13px] font-semibold text-[var(--text-primary)]">{user.name}</p>
            <p className="truncate text-[11.5px] text-[var(--text-muted)]">{user.email}</p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-text)]">
                {user.role}
              </span>
              <span className="text-[10.5px] text-[var(--text-faint)]">
                {workspace.name} · {memberCount}/{workspace.seats} seats
              </span>
            </div>
          </div>
          <div className="mt-1">
            <Link href="/settings" onClick={() => setOpen(false)} className="nav-item !py-1.5">
              Profile & preferences
            </Link>
            <Link href="/settings?tab=team" onClick={() => setOpen(false)} className="nav-item !py-1.5">
              Team & permissions
            </Link>
            <Link href="/integrations" onClick={() => setOpen(false)} className="nav-item !py-1.5">
              Integrations
            </Link>
            <Link href="/help" onClick={() => setOpen(false)} className="nav-item !py-1.5">
              Help & support
            </Link>
          </div>
          <form action={logoutAction} className="mt-1 border-t border-[var(--app-border)] pt-1">
            <button type="submit" className="nav-item w-full !py-1.5 text-left text-rose-600 hover:!bg-rose-50">
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
