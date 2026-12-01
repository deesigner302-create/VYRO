import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { members, sessions, users } from "@/db/schema";
import { ensureDemoWorkspace } from "@/lib/bootstrap";
import { SESSION_COOKIE, SESSION_DAYS, sessionCookieOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Redirects must never leak the server's internal bind address (e.g. 0.0.0.0:3000)
 * into the browser, so we always answer with a relative Location header.
 */
function relativeRedirect(location: string) {
  return new NextResponse(null, { status: 303, headers: { location } });
}

const ROLE_EMAILS: Record<string, string> = {
  owner: "alex@vyro.studio",
  admin: "maya@vyro.studio",
  editor: "jordan@vyro.studio",
  viewer: "priya@vyro.studio",
};

/**
 * One-click demo sign-in.
 * A plain <a> link (no client JS, no server action) so entering the workspace
 * always works, even if a browser blocks action responses or cookies in an iframe.
 */
async function signIn(request: Request) {
  await ensureDemoWorkspace();
  if (process.env.VYRO_PUBLIC_PREVIEW === "1") return relativeRedirect("/overview");

  const url = new URL(request.url);
  const role = (url.searchParams.get("role") ?? "owner").toLowerCase();
  const requestedNext = url.searchParams.get("next") ?? "/overview";
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/overview";
  const email = ROLE_EMAILS[role] ?? ROLE_EMAILS.owner;

  const userRows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = userRows[0];
  if (!user) {
    return relativeRedirect("/login?reason=seed");
  }

  const membership = await db
    .select()
    .from(members)
    .where(and(eq(members.userId, user.id)))
    .limit(1);
  if (!membership[0]) {
    return relativeRedirect("/login?reason=seed");
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await db.insert(sessions).values({
    token,
    userId: user.id,
    workspaceId: membership[0].workspaceId,
    expiresAt,
  });

  const response = relativeRedirect(next);
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(request.headers, expiresAt));
  return response;
}

export async function GET(request: Request) {
  return signIn(request);
}

export async function POST(request: Request) {
  return signIn(request);
}
