import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined, Link2, ShieldCheck, Sparkles } from "lucide-react";

export function ConnectionPrompt({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-[var(--accent-text)]">Your workspace</p>
        <h1 className="mt-2 text-[27px] font-bold tracking-tight text-[var(--text-primary)]">{title}</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">{description}</p>
      </div>
      <section className="relative overflow-hidden rounded-[28px] border border-[var(--accent-border)] bg-[var(--surface)] px-6 py-12 sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative max-w-xl">
          <span className="flex h-14 w-14 items-center justify-center rounded-[19px] bg-[var(--accent-soft)] text-[var(--accent-text)]"><ChartNoAxesCombined className="h-7 w-7" /></span>
          <h2 className="mt-6 text-[27px] font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-[36px]">Bring your performance <span className="vyro-gradient-text">into focus.</span></h2>
          <p className="mt-3 max-w-lg text-[13.5px] leading-7 text-[var(--text-secondary)]">Connect a supported social account to start bringing verified account information into VYRO. You'll see your real data here as integrations become available.</p>
          <Link href="/integrations" className="btn-primary mt-7"><Link2 className="h-4 w-4" /> Explore connections <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card p-5"><Sparkles className="h-5 w-5 text-[var(--accent-text)]" /><h3 className="mt-3 font-semibold text-[var(--text-primary)]">Made for clarity</h3><p className="mt-1 text-[12.5px] leading-5 text-[var(--text-muted)]">One place to follow your campaigns, content and account insights.</p></div>
        <div className="card p-5"><ShieldCheck className="h-5 w-5 text-[var(--accent-text)]" /><h3 className="mt-3 font-semibold text-[var(--text-primary)]">Your data, your access</h3><p className="mt-1 text-[12.5px] leading-5 text-[var(--text-muted)]">Account connections are authorized through official platform flows.</p></div>
      </div>
    </div>
  );
}
