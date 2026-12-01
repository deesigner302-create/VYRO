"use client";
import { useState, useTransition } from "react";
import { CheckCircle2, CreditCard, ExternalLink, LockKeyhole, ShieldCheck } from "lucide-react";
import { beginCheckout, openBillingPortal } from "@/lib/billing-actions";
import { Card, CardHeader, Badge } from "@/components/ui";

type Snapshot = { plan: string; status: string | null; periodEnd: string | null; sandbox: boolean; configured: boolean; proAvailable: boolean; agencyAvailable: boolean; schemaReady: boolean };
export function BillingPanel({ snapshot, isOwner }: {snapshot:Snapshot;isOwner:boolean}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const action = (which: "Pro" | "Agency" | "portal") => {
    setError("");
    startTransition(async () => {
      const result = which === "portal" ? await openBillingPortal() : await beginCheckout(which);
      if (!result.ok) {setError(result.error);return;}
      window.location.assign(result.url);
    });
  };
  return <div className="space-y-4">
    <Card>
      <CardHeader title="Billing & subscription" subtitle="Secure Paddle checkout, with plan access enabled only after a verified payment webhook." />
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4">
          <div><div className="mb-1 text-[11px] uppercase tracking-wide text-[var(--accent-text)]">Current workspace plan</div>
            <p className="text-[22px] font-semibold">{snapshot.plan}</p>
            <p className="text-[11px] text-[var(--text-muted)]">{snapshot.status ?? "No paid subscription"}{snapshot.periodEnd ? ` • Current period ends ${new Date(snapshot.periodEnd).toLocaleDateString()}` : ""}</p>
          </div><Badge tone={snapshot.status === "active" ? "success" : "violet"}>{snapshot.sandbox ? "Paddle SANDBOX" : "Paddle LIVE"}</Badge>
        </div>
        {!snapshot.schemaReady && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">Subscription database setup is pending. Your profile, team, and appearance settings remain accessible. Billing is disabled until the database migration is reviewed and applied.</p>}
        {snapshot.sandbox && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">Sandbox mode: test payments only. No real money will be charged. Switch to live only after merchant onboarding and webhook testing.</p>}
        {!snapshot.configured && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">Billing is not configured yet. The operator must add Paddle API credentials, two recurring price IDs and a webhook secret in Render. Paid plan buttons stay disabled.</p>}
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">{error}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {(["Pro","Agency"] as const).map(plan => <div key={plan} className="rounded-xl border border-[var(--app-border)] p-4">
            <h3 className="font-semibold">{plan}</h3>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">Recurring subscription. Exact price, currency and taxes are displayed by Paddle before payment.</p>
            <button type="button" className="btn-primary btn-sm mt-3" onClick={()=>action(plan)} disabled={!snapshot.schemaReady || !isOwner || pending || !snapshot.configured || (plan === "Pro" && !snapshot.proAvailable) || (plan === "Agency" && !snapshot.agencyAvailable) || Boolean(snapshot.status && ["active","trialing","past_due","paused"].includes(snapshot.status))}>
              <CreditCard className="h-3.5 w-3.5" /> Subscribe to {plan}
            </button>
          </div>)}
        </div>
        {snapshot.status && <button className="btn-secondary btn-sm" type="button" disabled={!snapshot.schemaReady || !isOwner || pending} onClick={()=>action("portal")}>Manage payment method, invoices & cancellation <ExternalLink className="h-3.5 w-3.5" /></button>}
        <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-muted)]"><span className="inline-flex items-center gap-1"><LockKeyhole className="h-3.5 w-3.5"/> Payment cards are handled by Paddle</span><span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5"/> Signed webhooks verify access</span><span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5"/> Owner-only billing controls</span></div>
      </div>
    </Card>
    <p className="text-[11px] text-[var(--text-muted)]">Note: This billing foundation does not yet enforce plan-specific API quotas or enable live social-media publishing. Configure those limits before accepting paying customers.</p>
  </div>;
}
