"use server";

import { desc, eq, and } from "drizzle-orm";
import { db } from "@/db";
import { billingCheckoutIntents, billingSubscriptions } from "@/db/schema";
import { authorize } from "@/lib/auth";
import { paddleApi, paddleSettings, type PaidPlan } from "@/lib/paddle";

type RedirectResult = { ok: true; url: string } | { ok: false; error: string };

function httpsCheckoutUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try { const url = new URL(value); return url.protocol === "https:" ? url.toString() : null; }
  catch { return null; }
}

export async function beginCheckout(plan: PaidPlan): Promise<RedirectResult> {
  const auth = await authorize("owner", "manage billing");
  if (auth.error) return { ok: false, error: auth.error.error ?? "Sign in as a workspace owner." };
  if (plan !== "Pro" && plan !== "Agency") return { ok: false, error: "Select a valid paid plan." };
  const ctx = auth.ctx;
  const cfg = paddleSettings();
  const priceId = cfg.priceIds[plan];
  if (!cfg.apiKey || !priceId) return { ok: false, error: "Paddle billing is not yet configured. Set the Paddle API key and plan price IDs first." };
  const existing = await db.select().from(billingSubscriptions).where(and(
    eq(billingSubscriptions.workspaceId, ctx.workspace.id),
  )).orderBy(desc(billingSubscriptions.updatedAt)).limit(1);
  if (existing[0] && ["active", "trialing", "past_due", "paused"].includes(existing[0].status)) {
    return { ok: false, error: "A subscription already exists. Use Manage billing to make changes instead of creating a duplicate." };
  }
  const [intent] = await db.insert(billingCheckoutIntents).values({
    workspaceId: ctx.workspace.id, requestedBy: ctx.user.id, plan, priceId,
  }).returning({ id: billingCheckoutIntents.id });
  try {
    const transaction = await paddleApi<{data:{id:string;checkout?:{url?:string|null}}}>("/transactions", {
      method: "POST",
      body: {
        items: [{ price_id: priceId, quantity: 1 }],
        collection_mode: "automatic",
        custom_data: { vyro_workspace_id: ctx.workspace.id, vyro_intent_id: intent.id },
      },
    });
    if (!transaction.data?.id) throw new Error("Paddle did not return a transaction ID.");
    await db.update(billingCheckoutIntents).set({transactionId:transaction.data.id}).where(eq(billingCheckoutIntents.id,intent.id));
    const checkoutUrl = httpsCheckoutUrl(transaction.data.checkout?.url);
    if (!checkoutUrl) return { ok: false, error: "Paddle checkout URL missing. Configure and approve your default payment link in the Paddle dashboard." };
    return { ok: true, url: checkoutUrl };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Payment provider unavailable." };
  }
}

export async function openBillingPortal(): Promise<RedirectResult> {
  const auth = await authorize("owner", "manage billing");
  if (auth.error) return { ok: false, error: auth.error.error ?? "Sign in as an owner." };
  const [latest] = await db.select().from(billingSubscriptions).where(eq(
    billingSubscriptions.workspaceId, auth.ctx.workspace.id,
  )).orderBy(desc(billingSubscriptions.updatedAt)).limit(1);
  if (!latest) return { ok: false, error: "No paid subscription exists for this workspace." };
  try {
    const result = await paddleApi<{data:{urls?:{general?:{overview?:string}}}}>(
      `/customers/${encodeURIComponent(latest.paddleCustomerId)}/portal-sessions`,
      {method:"POST", body:{subscription_ids:[latest.paddleSubscriptionId]}},
    );
    const url = httpsCheckoutUrl(result.data?.urls?.general?.overview);
    if (!url) return { ok: false, error: "Paddle did not return a billing portal link." };
    return {ok:true,url};
  } catch (error) {
    return {ok:false,error:error instanceof Error?error.message:"Could not open billing portal."};
  }
}
