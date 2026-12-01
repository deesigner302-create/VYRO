import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { instagramCredentials, socialAccounts } from "@/db/schema";
import { getSession, canManage } from "@/lib/auth";
import { instagramConfig, encryptInstagramToken, exchangeInstagramCode, fetchInstagramProfile } from "@/lib/instagram";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const done = (status: string) => {
    const response = NextResponse.redirect(new URL(`/integrations?instagram=${encodeURIComponent(status)}`, request.url));
    response.cookies.set("vyro_ig_oauth_state", "", {
      httpOnly: true, secure: true, sameSite: "lax", path: "/api/integrations/instagram", maxAge: 0,
    });
    return response;
  };
  if (request.nextUrl.searchParams.get("error")) return done("cancelled");
  const state = request.nextUrl.searchParams.get("state");
  const expected = request.cookies.get("vyro_ig_oauth_state")?.value;
  const code = request.nextUrl.searchParams.get("code")?.replace(/#_$/, "");
  if (!state || !expected || !code || !/^[a-f0-9]{48}$/.test(state) || !/^[a-f0-9]{48}$/.test(expected) ||
      !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expected))) return done("state");
  const ctx = await getSession({ allowDemoFallback: false });
  if (!ctx || ctx.viaFallback || !canManage(ctx.role, "admin") || process.env.VYRO_PUBLIC_PREVIEW === "1") return done("forbidden");
  const config = instagramConfig();
  if (!config) return done("config");
  try {
    const grant = await exchangeInstagramCode(code, config);
    const profile = await fetchInstagramProfile(grant.accessToken);
    await db.transaction(async (tx) => {
      const existing = await tx.select({ id: socialAccounts.id }).from(socialAccounts)
        .where(and(eq(socialAccounts.workspaceId, ctx.workspace.id), eq(socialAccounts.platform, "instagram")))
        .limit(1);
      const values = {
        handle: `@${profile.username}`, displayName: profile.displayName, followers: profile.followers,
        status: "connected" as const, isDemo: false,
        permissions: grant.permissions, lastSyncedAt: new Date(), engagementRate: "0",
        syncNote: "Real Instagram OAuth connection. Live profile and followers are available; publishing is not yet implemented.",
      };
      const account = existing[0]
        ? (await tx.update(socialAccounts).set(values).where(eq(socialAccounts.id, existing[0].id)).returning({id:socialAccounts.id}))[0]
        : (await tx.insert(socialAccounts).values({ workspaceId: ctx.workspace.id, platform: "instagram", ...values }).returning({id:socialAccounts.id}))[0];
      await tx.insert(instagramCredentials).values({
        accountId: account.id, workspaceId: ctx.workspace.id, instagramUserId: profile.instagramUserId,
        encryptedToken: encryptInstagramToken(grant.accessToken, config.key), expiresAt: grant.expiresAt,
        updatedAt: new Date(),
      }).onConflictDoUpdate({target: instagramCredentials.accountId, set: {
        instagramUserId: profile.instagramUserId,
        encryptedToken: encryptInstagramToken(grant.accessToken, config.key),
        expiresAt: grant.expiresAt, updatedAt: new Date(),
      }});
    });
    return done("connected");
  } catch (e) {
    // Do not put secrets, token exchanges, or raw provider errors in browser URLs or logs.
    console.error("Instagram OAuth callback failed (check Meta app ID, redirect URI, scopes and access roles)");
    return done("failed");
  }
}
