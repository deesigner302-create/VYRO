"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[vyro] unhandled error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-5">
      <div className="w-full max-w-md rounded-2xl border border-[var(--app-border)] bg-[var(--surface)] p-6 shadow-sm">
        <span className="vyro-mark flex h-9 w-9 items-center justify-center rounded-[10px] text-[15px] font-bold text-white">V</span>
        <h1 className="mt-4 text-[18px] font-semibold tracking-[-0.02em]">Something interrupted that page</h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
          VYRO hit an unexpected error while loading this view. Your workspace data is safe — retry, or head back to the
          sign-in page.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={reset} className="btn-primary btn-sm">
            <RotateCcw className="h-3.5 w-3.5" /> Try again
          </button>
          <a href="/login" className="btn-secondary btn-sm">
            Sign in
          </a>
        </div>
      </div>
    </div>
  );
}
