"use client";

import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "@/components/theme-toggle";
import { useState, useTransition } from "react";
import { ArrowRight, Loader2, TriangleAlert } from "lucide-react";
import { registerAction } from "./actions";

export function RegisterForm({ requiresCode }: { requiresCode: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await registerAction({ name, email, password, accessCode });
        if (!result.ok) return setError(result.error ?? "Unable to register.");
        window.location.assign("/overview");
      } catch { setError("Account creation failed. Please try again."); }
    });
  }
  return (
    <div className="w-full max-w-[430px] rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] p-6 shadow-sm sm:p-9">
      <div className="mb-6 flex items-center gap-2.5"><Image src="/brand/vyro-mark.png" alt="VYRO" width={44} height={44} className="vyro-logo h-11 w-11 object-contain" priority /><span className="text-[20px] font-bold text-[var(--text-primary)]">VYRO</span></div>
      <div className="mb-5 flex justify-end"><ThemeToggle /></div>
      <h1 className="text-[25px] font-semibold tracking-tight text-[var(--text-primary)]">Create your workspace</h1>
      <p className="mt-2 text-[13px] text-[var(--text-muted)]">Set up your personal space to plan, create and collaborate.</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <div><label className="label" htmlFor="name">Your name</label><input id="name" type="text" autoComplete="name" className="input" value={name} onChange={e => setName(e.target.value)} maxLength={80} required minLength={2} /></div>
        <div><label className="label" htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" className="input" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} required /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} className="input" value={password} onChange={e => setPassword(e.target.value)} required /><p className="mt-1.5 text-[11px] text-[var(--text-muted)]">12 characters minimum. Use a unique password.</p></div>
        {requiresCode && <div><label className="label" htmlFor="accessCode">Invite code</label><input id="accessCode" className="input" type="text" value={accessCode} onChange={e => setAccessCode(e.target.value)} required /></div>}
        {error && <p role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[12px] text-rose-700"><TriangleAlert className="h-4 w-4 shrink-0" />{error}</p>}
        <button className="btn-primary w-full !py-3" disabled={pending} type="submit">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Create account</button>
      </form>
      <p className="mt-5 text-center text-[12px] text-[var(--text-muted)]">Already have an account? <Link className="font-semibold text-[var(--accent-text)] hover:underline" href="/login">Sign in</Link></p>

    </div>
  );
}
