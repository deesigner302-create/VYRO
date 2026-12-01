import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-5">
      <div className="w-full max-w-md rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] p-6 shadow-sm">
        <span className="vyro-mark flex h-9 w-9 items-center justify-center rounded-[10px] text-[15px] font-bold text-white">V</span>
        <h1 className="mt-4 text-[18px] font-semibold tracking-[-0.02em]">This page doesn&apos;t exist</h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
          The link may be out of date. Return to your workspace or sign in to continue.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/overview" className="btn-primary btn-sm">
            Go to overview
          </Link>
          <a href="/login" className="btn-secondary btn-sm">
            Sign in
          </a>
        </div>
      </div>
    </div>
  );
}
