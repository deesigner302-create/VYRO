"use client";

import Link from "next/link";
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
    <div className="w-full max-w-[430px] rounded-2xl border border-[#e9e9f0] bg-white p-6 shadow-sm sm:p-9">
      <div className="mb-6 flex items-center gap-2.5"><span className="vyro-mark flex h-9 w-9 items-center justify-center rounded-[10px] text-[16px] font-bold text-white">V</span><span className="text-[20px] font-bold text-[#20212b]">VYRO</span></div>
      <h1 className="text-[25px] font-semibold tracking-tight text-[#20212b]">Create your workspace</h1>
      <p className="mt-2 text-[13px] text-[#858797]">Your own private VYRO account. No shared demo logins.</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <div><label className="label" htmlFor="name">Your name</label><input id="name" type="text" autoComplete="name" className="input" value={name} onChange={e => setName(e.target.value)} maxLength={80} required minLength={2} /></div>
        <div><label className="label" htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" className="input" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} required /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} className="input" value={password} onChange={e => setPassword(e.target.value)} required /><p className="mt-1.5 text-[11px] text-[#858797]">12 characters minimum. Use a unique password.</p></div>
        {requiresCode && <div><label className="label" htmlFor="accessCode">Invite code</label><input id="accessCode" className="input" type="text" value={accessCode} onChange={e => setAccessCode(e.target.value)} required /></div>}
        {error && <p role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[12px] text-rose-700"><TriangleAlert className="h-4 w-4 shrink-0" />{error}</p>}
        <button className="btn-primary w-full !py-3" disabled={pending} type="submit">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Create account</button>
      </form>
      <p className="mt-5 text-center text-[12px] text-[#858797]">Already have an account? <Link className="font-semibold text-[#635bdb] hover:underline" href="/login">Sign in</Link></p>
      <p className="mt-6 text-center text-[11px] leading-relaxed text-[#a2a4b3]">Beta workspace: drafts and campaigns save to the database; social-platform publishing remains simulated.</p>
    </div>
  );
}
