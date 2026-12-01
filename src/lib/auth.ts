import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { members, sessions, users, workspaces } from "@/db/schema";
import type { MemberRole, UserSettings, WorkspaceSettings } from "@/db/schema";
import { ROLE_RANK } from "./constants";

export const SESSION_COOKIE = "vyro_session";
export const SESSION_DAYS = 14;

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(key, "hex");
  if (expected.length !== derived.length) return false;
  return crypto.timingSafeEqual(expected, derived);
}

export type SessionContext = {
  user: {
    id: string;
    name: string;
    email: string;
    initials: string;
    avatarColor: string;
    jobTitle: string;
    settings: UserSettings;
  };
  workspace: {
    id: string;
    name: string;
    slug: string;
    plan: string;
    seats: number;
    renewalDate: string | null;
    settings: WorkspaceSettings;
  };
  role: MemberRole;
  memberId: string;
  viaFallback: boolean;
};

const PUBLIC_PREVIEW = process.env.VYRO_PUBLIC_PREVIEW === "1";
const GUEST_DEMO = process.env.VYRO_GUEST_DEMO === "1";
// Guest access always uses the seeded Viewer; never expose the sample Owner.
const FALLBACK_EMAIL = "priya@vyro.studio";

/**
 * Some preview iframes block cookies entirely, which would otherwise trap a
 * visitor on the sign-in screen forever. For this demo workspace we fall back to
 * the seeded owner account so the product can always be explored. The fallback is
 * opt-out-able and is never used on the sign-in screen itself.
 */
async function demoFallbackSession(): Promise<SessionContext | null> {
  if (!PUBLIC_PREVIEW && !GUEST_DEMO) return null;

  const rows = await db
    .select({ user: users, workspace: workspaces, role: members.role, memberId: members.id })
    .from(users)
    .innerJoin(members, eq(members.userId, users.id))
    .innerJoin(workspaces, eq(members.workspaceId, workspaces.id))
    .where(eq(users.email, FALLBACK_EMAIL))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    user: {
      id: row.user.id,
      name: row.user.name,
      email: row.user.email,
      initials: row.user.initials,
      avatarColor: row.user.avatarColor,
      jobTitle: row.user.jobTitle,
      settings: row.user.settings,
    },
    workspace: {
      id: row.workspace.id,
      name: row.workspace.name,
      slug: row.workspace.slug,
      plan: row.workspace.plan,
      seats: row.workspace.seats,
      renewalDate: row.workspace.renewalDate,
      settings: row.workspace.settings,
    },
    role: row.role,
    memberId: row.memberId,
    viaFallback: true,
  };
}

export async function getSession(options: { allowDemoFallback?: boolean } = {}): Promise<SessionContext | null> {
  // Public viewers always see the seeded Viewer account, even with an old owner cookie.
  if (PUBLIC_PREVIEW) return demoFallbackSession();
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) {
    return options.allowDemoFallback && GUEST_DEMO ? demoFallbackSession() : null;
  }

  const rows = await db
    .select({
      user: users,
      workspace: workspaces,
      role: members.role,
      memberId: members.id,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(workspaces, eq(sessions.workspaceId, workspaces.id))
    .innerJoin(
      members,
      and(eq(members.userId, sessions.userId), eq(members.workspaceId, sessions.workspaceId)),
    )
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);

  const row = rows[0];
  if (!row) {
    // Expired session: only public, read-only navigation can use a sample Viewer.
    return options.allowDemoFallback && GUEST_DEMO ? demoFallbackSession() : null;
  }

  return {
    user: {
      id: row.user.id,
      name: row.user.name,
      email: row.user.email,
      initials: row.user.initials,
      avatarColor: row.user.avatarColor,
      jobTitle: row.user.jobTitle,
      settings: row.user.settings,
    },
    workspace: {
      id: row.workspace.id,
      name: row.workspace.name,
      slug: row.workspace.slug,
      plan: row.workspace.plan,
      seats: row.workspace.seats,
      renewalDate: row.workspace.renewalDate,
      settings: row.workspace.settings,
    },
    role: row.role,
    memberId: row.memberId,
    viaFallback: false,
  };
}

export async function requireSession(): Promise<SessionContext> {
  const session = await getSession({ allowDemoFallback: true });
  if (!session) redirect("/login?reason=session");
  return session;
}

/**
 * Cookie policy has to work in every preview environment:
 * - plain HTTP previews reject `Secure` cookies entirely,
 * - cross-site iframes reject `SameSite=Lax`,
 * so we derive the flags from the incoming request instead of hardcoding them.
 */
export function sessionCookieOptions(requestHeaders: Headers, expiresAt: Date) {
  const forwardedProto = (requestHeaders.get("x-forwarded-proto") ?? "").split(",")[0].trim();
  const isHttps = forwardedProto === "https" || requestHeaders.get("x-forwarded-ssl") === "on";
  const isCrossSite = requestHeaders.get("sec-fetch-site") === "cross-site";
  const embedded = isCrossSite || requestHeaders.get("sec-fetch-dest") === "iframe";

  return {
    httpOnly: true,
    sameSite: (embedded && isHttps ? "none" : "lax") as "none" | "lax",
    secure: isHttps,
    path: "/",
    expires: expiresAt,
  };
}

export async function createSession(userId: string, workspaceId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await db.insert(sessions).values({ token, userId, workspaceId, expiresAt });

  const requestHeaders = await headers();
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions(requestHeaders, expiresAt));
  return token;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.token, token));
  }
  store.delete(SESSION_COOKIE);
}

export function canManage(role: MemberRole, minimum: MemberRole) {
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

export type ActionResult = {
  ok: boolean;
  error?: string;
  message?: string;
  id?: string;
};

export const fail = (error: string): ActionResult => ({ ok: false, error });
export const done = (message?: string, id?: string): ActionResult => ({ ok: true, message, id });

export async function authorize(
  minimum: MemberRole,
  actionLabel: string,
): Promise<{ ctx: SessionContext; error?: undefined } | { ctx?: undefined; error: ActionResult }> {
  if (PUBLIC_PREVIEW) {
    return { error: fail("This is a public read-only preview. Changes are disabled.") };
  }
  const ctx = await getSession({ allowDemoFallback: true });
  if (ctx?.viaFallback) {
    return { error: fail("Sign in to save changes. The public demo is read-only.") };
  }
  if (!ctx) {
    return { error: fail("Your session expired. Please sign in again.") };
  }
  if (!canManage(ctx.role, minimum)) {
    return {
      error: fail(
        `Your ${ctx.role} role can't ${actionLabel}. Ask a workspace owner or admin for access.`,
      ),
    };
  }
  return { ctx };
}
