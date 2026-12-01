import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSession, canManage } from "@/lib/auth";
import { instagramConfig } from "@/lib/instagram";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const ctx = await getSession({ allowDemoFallback: false });
  if (!ctx) return NextResponse.redirect(new URL("/login", request.url));
  if (ctx.viaFallback || !canManage(ctx.role, "admin") || process.env.VYRO_PUBLIC_PREVIEW === "1") {
    return NextResponse.redirect(new URL("/integrations?instagram=forbidden", request.url));
  }
  const config = instagramConfig();
  if (!config) return NextResponse.redirect(new URL("/integrations?instagram=config", request.url));
  const state = crypto.randomBytes(24).toString("hex");
  const url = new URL("https://www.instagram.com/oauth/authorize");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", process.env.INSTAGRAM_OAUTH_SCOPES || "instagram_business_basic");
  url.searchParams.set("state", state);
  const response = NextResponse.redirect(url);
  response.cookies.set("vyro_ig_oauth_state", state, {
    httpOnly: true, secure: true, sameSite: "lax", path: "/api/integrations/instagram", maxAge: 600,
  });
  return response;
}
