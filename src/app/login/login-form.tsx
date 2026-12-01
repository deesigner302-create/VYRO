"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Loader2, Lock, Mail, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import { loginAction } from "./actions";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

const DEMO_ACCOUNTS = [
  { name: "Alex Morgan", email: "alex@vyro.studio", role: "Owner", color: "#635BDB", detail: "Full access" },
  { name: "Maya Chen", email: "maya@vyro.studio", role: "Admin", color: "#0E9F8F", detail: "Team + content" },
  { name: "Jordan Reyes", email: "jordan@vyro.studio", role: "Editor", color: "#F59E0B", detail: "Create + schedule" },
  { name: "Priya Nair", email: "priya@vyro.studio", role: "Viewer", color: "#EC4899", detail: "Read only" },
];

export function LoginForm({ sessionReason }: { sessionReason?: string }) {
  const { push } = useToast();
  const [email, setEmail] = useState("alex@vyro.studio");
  const [password, setPassword] = useState("vyro-demo");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (nextEmail = email, nextPassword = password) => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await loginAction(nextEmail, nextPassword);
        if (!result.ok) {
          setError(result.error ?? "Unable to sign in.");
          return;
        }
        push({ title: "Welcome back", description: "Signed in to the Vyro Studio demo workspace.", variant: "success" });
        // Full document navigation guarantees the new session cookie is sent.
        window.location.assign("/overview");
      } catch {
        setError("That request didn't complete. Use the one-click demo entry below instead.");
      }
    });
  };

  return (
    <div className="w-full max-w-[430px]">
      <div className="mb-7 flex items-center gap-2.5 lg:hidden">
        <span className="vyro-mark flex h-9 w-9 items-center justify-center rounded-[10px] text-[16px] font-bold text-white">V</span>
        <span className="text-[19px] font-bold tracking-[-0.03em] text-[#20212b]">VYRO</span>
      </div>

      <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[#20212b]">Enter your workspace</h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#858797]">
        Jump straight into the fully populated demo workspace, or sign in with a demo role.
      </p>

      {sessionReason && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] leading-relaxed text-amber-800">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {sessionReason === "seed"
              ? "The demo workspace was still being prepared. Try the one-click entry again."
              : "Your session ended or this browser blocked the session cookie. Use the one-click entry below to continue."}
          </span>
        </div>
      )}

      <a href="/api/auth/demo?role=owner" className="btn-primary mt-5 w-full !py-2.5">
        <Sparkles className="h-4 w-4" />
        Enter demo workspace as Owner
        <ArrowRight className="h-4 w-4" />
      </a>
      <p className="mt-1.5 flex items-center justify-center gap-1 text-[10.5px] text-[#a2a4b3]">
        <ShieldCheck className="h-3 w-3" /> One click, no password. Sample data only.
      </p>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#e9e9f0]" />
        <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#a2a4b3]">or explore a role</span>
        <span className="h-px flex-1 bg-[#e9e9f0]" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {DEMO_ACCOUNTS.map((account) => (
          <a
            key={account.email}
            href={`/api/auth/demo?role=${account.role.toLowerCase()}`}
            className="group flex items-center gap-2.5 rounded-xl border border-[#e9e9f0] bg-white px-3 py-2.5 text-left transition hover:border-[#d9d1ff] hover:bg-[#faf9ff]"
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold text-white"
              style={{ background: account.color }}
            >
              {account.name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-semibold text-[#20212b]">{account.role}</span>
              <span className="block truncate text-[10px] text-[#858797]">{account.detail}</span>
            </span>
          </a>
        ))}
      </div>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#e9e9f0]" />
        <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#a2a4b3]">or use credentials</span>
        <span className="h-px flex-1 bg-[#e9e9f0]" />
      </div>

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div>
          <label className="label" htmlFor="email">
            Work email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a2a4b3]" />
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              className="input !pl-9"
              placeholder="you@studio.com"
              required
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a2a4b3]" />
            <input
              id="password"
              name="password"
              type="password"
              value={password}
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              className="input !pl-9"
              placeholder="••••••••"
              required
            />
          </div>
          <p className="field-hint">Demo password for every role: vyro-demo</p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" disabled={pending} className={cn("btn-secondary w-full !py-2.5")}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Sign in with credentials
          {!pending && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>

      <p className="mt-5 text-center text-[11px] leading-relaxed text-[#a2a4b3]">
        VYRO is running in demo mode. Publishing, inbox replies and integrations are simulated and clearly labelled —
        no live social platform is contacted.
      </p>
    </div>
  );
}
