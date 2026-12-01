import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { instagramCredentials, socialAccounts } from "@/db/schema";

export function instagramConfig() {
  const clientId = process.env.INSTAGRAM_CLIENT_ID;
  const clientSecret = process.env.INSTAGRAM_CLIENT_SECRET;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;
  const key = process.env.VYRO_TOKEN_ENCRYPTION_KEY;
  if (!clientId || !clientSecret || !redirectUri || !key || !/^[a-f0-9]{64}$/i.test(key)) return null;
  const callback = new URL(redirectUri);
  if (callback.protocol !== "https:" || callback.pathname !== "/api/integrations/instagram/callback") return null;
  return { clientId, clientSecret, redirectUri, key: Buffer.from(key, "hex") };
}

export function encryptInstagramToken(token: string, key: Buffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), body.toString("base64url")].join(".");
}

export function decryptInstagramToken(encoded: string, key: Buffer) {
  const parts = encoded.split(".");
  if (parts.length !== 3) throw new Error("Invalid token encoding");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(parts[0], "base64url"));
  decipher.setAuthTag(Buffer.from(parts[1], "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(parts[2], "base64url")), decipher.final()]).toString("utf8");
}

type ApiError = { error?: { message?: string }; error_message?: string };

async function jsonOrThrow(response: Response): Promise<Record<string, unknown>> {
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown> & ApiError;
  if (!response.ok) {
    const message = (typeof data.error === "object" && data.error?.message) || data.error_message || "Instagram API request failed";
    throw new Error(message.slice(0, 240));
  }
  return data;
}

export async function exchangeInstagramCode(code: string, config: NonNullable<ReturnType<typeof instagramConfig>>) {
  const body = new FormData();
  body.set("client_id", config.clientId);
  body.set("client_secret", config.clientSecret);
  body.set("grant_type", "authorization_code");
  body.set("redirect_uri", config.redirectUri);
  body.set("code", code);
  const initial = await jsonOrThrow(await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST", body, cache: "no-store",
  }));
  const first = Array.isArray(initial.data) ? initial.data[0] : initial;
  const shortToken = (first as Record<string, unknown>)?.access_token;
  if (typeof shortToken !== "string") throw new Error("Instagram did not return an access token");
  const longUrl = new URL("https://graph.instagram.com/access_token");
  longUrl.searchParams.set("grant_type", "ig_exchange_token");
  longUrl.searchParams.set("client_secret", config.clientSecret);
  longUrl.searchParams.set("access_token", shortToken);
  const long = await jsonOrThrow(await fetch(longUrl, { cache: "no-store" }));
  if (typeof long.access_token !== "string") throw new Error("Instagram did not issue a long-lived token");
  const expiresIn = Number(long.expires_in);
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) throw new Error("Invalid Instagram token expiry");
  const permissions = (first as Record<string, unknown>)?.permissions;
  return {
    accessToken: long.access_token,
    expiresAt: new Date(Date.now() + expiresIn * 1000),
    permissions: typeof permissions === "string" ? permissions.split(",").filter(Boolean) : ["instagram_business_basic"],
  };
}

export async function fetchInstagramProfile(token: string) {
  const url = new URL("https://graph.instagram.com/v27.0/me");
  url.searchParams.set("fields", "user_id,username,name,account_type,followers_count");
  url.searchParams.set("access_token", token);
  const payload = await jsonOrThrow(await fetch(url, { cache: "no-store" }));
  const profile = (Array.isArray(payload.data) ? payload.data[0] : payload) as Record<string, unknown>;
  const id = profile?.user_id ?? profile?.id;
  if ((typeof id !== "string" && typeof id !== "number") || typeof profile.username !== "string") {
    throw new Error("Instagram profile could not be verified");
  }
  return {
    instagramUserId: String(id),
    username: profile.username,
    displayName: typeof profile.name === "string" && profile.name ? profile.name : profile.username,
    followers: typeof profile.followers_count === "number" ? Math.max(0, profile.followers_count) : 0,
  };
}

export async function refreshInstagramAccount(workspaceId: string, accountId: string) {
  const config = instagramConfig();
  if (!config) throw new Error("Instagram credentials or encryption key missing");
  const rows = await db.select().from(instagramCredentials).where(and(
    eq(instagramCredentials.accountId, accountId), eq(instagramCredentials.workspaceId, workspaceId),
  )).limit(1);
  const credential = rows[0];
  if (!credential) throw new Error("No Instagram authorization found. Reconnect the account.");
  if (credential.expiresAt.getTime() <= Date.now()) throw new Error("Instagram token expired. Reconnect the account.");
  let token = decryptInstagramToken(credential.encryptedToken, config.key);
  let newExpiry: Date | undefined;
  // Refresh a still-valid token before it expires. Meta requires it to be at least 24 hours old.
  if (credential.expiresAt.getTime() - Date.now() < 10 * 86400000 &&
      Date.now() - credential.updatedAt.getTime() > 25 * 3600000) {
    const url = new URL("https://graph.instagram.com/refresh_access_token");
    url.searchParams.set("grant_type", "ig_refresh_token");
    url.searchParams.set("access_token", token);
    const data = await jsonOrThrow(await fetch(url, { cache: "no-store" }));
    if (typeof data.access_token === "string" && Number(data.expires_in) > 0) {
      token = data.access_token;
      newExpiry = new Date(Date.now() + Number(data.expires_in) * 1000);
    }
  }
  const profile = await fetchInstagramProfile(token);
  await db.transaction(async (tx) => {
    await tx.update(socialAccounts).set({
      handle: `@${profile.username}`,
      displayName: profile.displayName,
      followers: profile.followers,
      lastSyncedAt: new Date(),
      syncNote: "Instagram profile and follower count synced. External publishing and detailed analytics are not enabled.",
      status: "connected",
      isDemo: false,
    }).where(and(eq(socialAccounts.id, accountId), eq(socialAccounts.workspaceId, workspaceId)));
    if (newExpiry) {
      await tx.update(instagramCredentials).set({
        encryptedToken: encryptInstagramToken(token, config.key), expiresAt: newExpiry, updatedAt: new Date(),
      }).where(eq(instagramCredentials.accountId, accountId));
    }
  });
  return profile;
}
