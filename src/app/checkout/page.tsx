import { CreditCard, ShieldCheck } from "lucide-react";
import { CheckoutLoader } from "./checkout-loader";

export const dynamic = "force-dynamic";

// Paddle's "default payment link" page. Paddle appends ?_ptxn=<transaction-id>.
// This route never grants a subscription: only a verified webhook can do that.
export default function CheckoutPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN);
  const sandbox = process.env.PADDLE_ENVIRONMENT !== "live";
  return (
    <main className="min-h-screen bg-[var(--surface-hover)] px-5 py-12 text-[var(--text-primary)]">
      <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] p-6 shadow-sm sm:p-10">
        <div className="flex items-center gap-3"><CreditCard className="h-7 w-7 text-[var(--accent-text)]" /><h1 className="text-2xl font-bold">VYRO — Secure checkout</h1></div>
        <p className="text-sm text-[var(--text-secondary)]">Payments, invoices, and subscriptions are handled securely by Paddle. Your VYRO plan changes only after Paddle confirms the subscription.</p>
        <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 text-sm">
          {sandbox ? "Paddle sandbox — this checkout is for testing, not real charges." : "Paddle live — check the amount and billing terms before paying."}
        </div>
        {configured ? <CheckoutLoader sandbox={sandbox} token={process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN!} /> :
          <p role="alert" className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">Payment checkout is not configured yet. Contact the VYRO operator.</p>}
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]"><ShieldCheck className="h-4 w-4" /> VYRO never receives or stores your full card number.</div>
        <a href="/settings?tab=billing" className="text-sm font-semibold text-[var(--accent-text)] underline">Return to billing</a>
      </div>
    </main>
  );
}
