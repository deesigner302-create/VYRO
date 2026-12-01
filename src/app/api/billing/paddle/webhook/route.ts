import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { billingCheckoutIntents, billingSubscriptions, billingWebhookEvents, workspaces } from "@/db/schema";
import { paddleSettings, validPaddleSignature } from "@/lib/paddle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaddleSubscriptionData = {
  id?: string;
  status?: string;
  customer_id?: string;
  transaction_id?: string | null;
  custom_data?: Record<string, unknown> | null;
  items?: Array<{price?:{id?:string};price_id?:string}>;
  current_billing_period?: {ends_at?:string|null} | null;
};
type PaddleEvent = {
  event_id?: string;
  event_type?: string;
  occurred_at?: string;
  data?: PaddleSubscriptionData;
};

const eventTypes = new Set([
  "subscription.created", "subscription.activated", "subscription.updated", "subscription.trialing",
  "subscription.past_due", "subscription.paused", "subscription.resumed", "subscription.canceled",
]);

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > 1024 * 1024) return new NextResponse("Webhook too large", {status:413});
  if (!validPaddleSignature(raw, request.headers.get("paddle-signature"), process.env.PADDLE_WEBHOOK_SECRET)) {
    return new NextResponse("Invalid signature", {status:401});
  }
  let event: PaddleEvent;
  try { event = JSON.parse(raw) as PaddleEvent; }
  catch { return new NextResponse("Invalid JSON",{status:400}); }
  if (!event.event_id || !event.event_type || !event.occurred_at || !event.data) {
    return new NextResponse("Invalid event",{status:400});
  }
  const occurredAt = new Date(event.occurred_at);
  if (Number.isNaN(occurredAt.getTime())) return new NextResponse("Invalid event time",{status:400});
  const cfg = paddleSettings();
  try {
    await db.transaction(async (tx) => {
      const inserted = await tx.insert(billingWebhookEvents).values({
        eventId: event.event_id!, eventType: event.event_type!, occurredAt,
      }).onConflictDoNothing().returning({eventId: billingWebhookEvents.eventId});
      if (!inserted.length || !eventTypes.has(event.event_type!)) return;
      const data = event.data!;
      // Copy optional webhook fields into immutable locals, then narrow them once.
      // Drizzle insert/update must receive definite strings (never undefined).
      const subscriptionId = data.id;
      const customerId = data.customer_id;
      const subscriptionStatus = data.status;
      if (typeof subscriptionId !== "string" || !subscriptionId ||
          typeof customerId !== "string" || !customerId ||
          typeof subscriptionStatus !== "string" || !subscriptionStatus) {
        throw new Error("Missing subscription fields");
      }
      const prev = await tx.select().from(billingSubscriptions).where(
        eq(billingSubscriptions.paddleSubscriptionId,subscriptionId),
      ).limit(1);
      if (prev[0] && prev[0].eventOccurredAt.getTime() >= occurredAt.getTime()) return;
      // Price ID comes from Paddle-signed subscription data, not a browser request.
      const priceId = data.items?.[0]?.price?.id ?? data.items?.[0]?.price_id;
      const plan = priceId === cfg.priceIds.Pro ? "Pro" : priceId === cfg.priceIds.Agency ? "Agency" : null;
      if (!priceId || !plan) throw new Error("Subscription price not recognized — manual review required");
      let workspaceId = prev[0]?.workspaceId;
      if (!workspaceId) {
        const intentId = data.custom_data?.vyro_intent_id;
        const workspaceHint = data.custom_data?.vyro_workspace_id;
        let intent;
        if (typeof intentId === "string") {
          [intent] = await tx.select().from(billingCheckoutIntents).where(eq(billingCheckoutIntents.id,intentId)).limit(1);
        }
        if (!intent && typeof data.transaction_id === "string") {
          [intent] = await tx.select().from(billingCheckoutIntents).where(eq(billingCheckoutIntents.transactionId,data.transaction_id)).limit(1);
        }
        if (!intent || intent.priceId !== priceId || intent.plan !== plan ||
            (typeof workspaceHint === "string" && workspaceHint !== intent.workspaceId)) {
          throw new Error("No verified checkout intent for subscription");
        }
        workspaceId = intent.workspaceId;
      }
      // Workspace must resolve from an existing subscription or a verified checkout intent.
      // Reject malformed events rather than inserting an undefined foreign key.
      if (!workspaceId) throw new Error("Missing workspace for subscription");
      const period = data.current_billing_period?.ends_at ? new Date(data.current_billing_period.ends_at) : null;
      const periodEnd = period && !Number.isNaN(period.getTime()) ? period : null;
      await tx.insert(billingSubscriptions).values({
        workspaceId, paddleSubscriptionId:subscriptionId, paddleCustomerId:customerId,
        plan,priceId,status:subscriptionStatus,periodEnd,eventOccurredAt:occurredAt,
      }).onConflictDoUpdate({target:billingSubscriptions.paddleSubscriptionId,set:{
        paddleCustomerId:customerId,plan,priceId,status:subscriptionStatus,periodEnd,eventOccurredAt:occurredAt,updatedAt:new Date(),
      }});
      // Only signed events can grant entitlements. Past due/paused/canceled lose access.
      const paid = ["active","trialing"].includes(subscriptionStatus);
      await tx.update(workspaces).set({
        plan: paid ? plan : "Free Beta",
        renewalDate: paid && periodEnd ? periodEnd.toISOString().slice(0,10) : null,
      }).where(eq(workspaces.id,workspaceId));
    });
    return NextResponse.json({ok:true});
  } catch (error) {
    console.error("Paddle webhook failed:", error instanceof Error ? error.message : "unknown");
    // Non-2xx lets Paddle retry after DB failures; never mark unprocessed events as successful.
    return new NextResponse("Webhook processing failed",{status:500});
  }
}
