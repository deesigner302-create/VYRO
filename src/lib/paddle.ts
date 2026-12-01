import crypto from "node:crypto";

export type PaidPlan = "Pro" | "Agency";

// Default to sandbox, to prevent test deployments from charging real cards.
export function paddleSettings() {
  const apiKey = process.env.PADDLE_API_KEY;
  const environment = process.env.PADDLE_ENVIRONMENT === "live" ? "live" : "sandbox";
  const priceIds: Record<PaidPlan, string | undefined> = {
    Pro: process.env.PADDLE_PRICE_ID_PRO,
    Agency: process.env.PADDLE_PRICE_ID_AGENCY,
  };
  return {
    apiKey,
    environment,
    priceIds,
    baseUrl: environment === "live" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com",
    configured: Boolean(apiKey && priceIds.Pro && priceIds.Agency),
  };
}

export async function paddleApi<T>(path: string, options: { method?: "POST" | "GET"; body?: unknown } = {}): Promise<T> {
  const cfg = paddleSettings();
  if (!cfg.apiKey) throw new Error("Paddle is not configured; ask the workspace operator to add PADDLE_API_KEY.");
  const response = await fetch(`${cfg.baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      "Content-Type": "application/json",
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const result = (await response.json().catch(() => null)) as T & { error?: { code?: string; detail?: string } } | null;
  if (!response.ok || !result) {
    // Avoid logging complete Paddle responses or internal API tokens.
    const errorCode = result?.error?.code ?? `HTTP_${response.status}`;
    throw new Error(`Paddle API rejected the request (${errorCode}). Check your API key, approved domain and price IDs.`);
  }
  return result;
}

// Raw request body is mandatory; never parse/serialize JSON before verifying a signature.
export function validPaddleSignature(raw: string, signature: string | null, secret: string | undefined): boolean {
  if (!signature || !secret) return false;
  const fields = signature.split(";").map((part) => part.trim());
  const timestamp = fields.find((field) => field.startsWith("ts="))?.slice(3);
  const signatures = fields.filter((field) => field.startsWith("h1=")).map((field) => field.slice(3));
  if (!timestamp || !/^\d{10,}$/.test(timestamp) || !signatures.length) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}:${raw}`).digest();
  return signatures.some((hex) => {
    if (!/^[a-f0-9]{64}$/i.test(hex)) return false;
    const actual = Buffer.from(hex, "hex");
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  });
}
