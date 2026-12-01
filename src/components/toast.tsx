"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error" | "info";
type ToastItem = { id: string; title: string; description?: string; variant: ToastVariant };

type ToastInput = { title: string; description?: string; variant?: ToastVariant };

const ToastContext = createContext<{ push: (toast: ToastInput) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((toast: ToastInput) => {
    const id = Math.random().toString(36).slice(2);
    setItems((prev) => [...prev.slice(-2), { id, variant: toast.variant ?? "success", ...toast }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 4600);
  }, []);

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:left-auto sm:right-6 sm:items-end sm:px-0">
        {items.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--surface)] p-3.5 shadow-[0_18px_45px_-20px_rgba(32,33,43,0.45)]"
            role="status"
          >
            <span
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                item.variant === "success" && "bg-emerald-50 text-emerald-600",
                item.variant === "error" && "bg-rose-50 text-rose-600",
                item.variant === "info" && "bg-violet-50 text-violet-600",
              )}
            >
              {item.variant === "success" && <CheckCircle2 className="h-4 w-4" />}
              {item.variant === "error" && <TriangleAlert className="h-4 w-4" />}
              {item.variant === "info" && <Info className="h-4 w-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[var(--text-primary)]">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--text-secondary)]">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => remove(item.id)}
              className="rounded-md p-1 text-[var(--text-faint)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return { push: () => undefined };
  }
  return context;
}
