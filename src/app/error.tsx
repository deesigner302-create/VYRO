"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[vyro] unhandled error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f7fa] px-5">
      <div className="w-full max-w-md rounded-2xl border border-[#e9e9f0] bg-white p-6 shadow-sm">
        <span className="vyro-mark flex h-9 w-9 items-center justify-center rounded-[10px] text-[15px] font-bold text-white">V</span>
        <h1 className="mt-4 text-[18px] font-semibold tracking-[-0.02em]">Something interrupted that page</h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#858797]">
          VYRO hit an unexpected error while loading this view. Your workspace data is safe — retry, or head back to the
          demo workspace entry point.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={reset} className="btn-primary btn-sm">
            <RotateCcw className="h-3.5 w-3.5" /> Try again
          </button>
          <a href="/api/auth/demo?role=owner" className="btn-secondary btn-sm">
            Re-enter demo workspace
          </a>
        </div>
      </div>
    </div>
  );
}
