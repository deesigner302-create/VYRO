"use client";

import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "@/components/theme-toggle";
import { useState, useTransition } from "react";
import { ArrowRight, Loader2, Lock, Mail, TriangleAlert } from "lucide-react";
import { loginAction } from "./actions";

export function LoginForm({ sessionReason, allowSignup }: { sessionReason?: string; allowSignup: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await loginAction(email, password);
        if (!result.ok) return setError(result.error ?? "Unable to sign in.");
        window.location.assign("/overview");
      } catch { setError("Unable to sign in right now. Please try again."); }
    });
  }
  return (
    <div className="w-full max-w-[430px]">
      <div className="mb-7 flex items-center gap-2.5 lg:hidden">
        <Image src="/brand/vyro-mark.png" alt="VYRO" width={44} height={44} className="vyro-logo h-11 w-11 object-contain" priority />
        <span className="text-[19px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">VYRO</span>
      </div>
      <div className="mb-6 flex justify-end"><ThemeToggle /></div>
      <h2 className="text-[26px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">Welcome back</h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-muted)]">Sign in to manage your private VYRO workspace.</p>
      {sessionReason && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">Your session has ended. Please sign in again.</p>}
      <form className="mt-7 space-y-4" onSubmit={submit}>
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-faint)]" />
            <input id="email" name="email" className="input !pl-9" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} required />
          </div>
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <div className="relative"><Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-faint)]" />
            <input id="password" name="password" className="input !pl-9" type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
        </div>
        {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
        <button type="submit" disabled={pending} className="btn-primary w-full !py-3">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Sign in
        </button>
      </form>
      {allowSignup && <p className="mt-5 text-center text-[12px] text-[var(--text-muted)]">New to VYRO? <Link href="/register" className="font-semibold text-[var(--accent-text)] hover:underline">Create a free account</Link></p>}

    </div>
  );
}
