"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plug, RefreshCw, Unplug } from "lucide-react";
import type { Platform } from "@/db/schema";
import { PLATFORM_META } from "@/lib/constants";
import { disconnectAccount, syncAccount } from "@/lib/actions";
import { useToast } from "@/components/toast";
import { relativeTime } from "@/lib/utils";

export function AccountActions({
  id,
  platform,
  status,
  canManage,
  lastSynced,
  compact,
  isDemo = true,
}: {
  id: string;
  platform: Platform;
  status: string;
  canManage: boolean;
  lastSynced: string | null;
  compact?: boolean;
  isDemo?: boolean;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [pending, startTransition] = useTransition();

  const run = (task: () => Promise<{ ok: boolean; error?: string; message?: string }>) => {
    startTransition(async () => {
      const result = await task();
      push({
        title: result.ok ? "Done" : "Action blocked",
        description: result.message ?? result.error,
        variant: result.ok ? "success" : "error",
      });
      if (result.ok) router.refresh();
    });
  };

  const liveInstagram = platform === "instagram" && status === "connected" && !isDemo;
  const needsInstagramOAuth = platform === "instagram" && !liveInstagram;

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-1.5">
        {status === "connected" && !isDemo && id && !needsInstagramOAuth && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => syncAccount(id))}
            className="btn-secondary btn-sm"
            title="Sync authorized account"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            {!compact && "Sync"}
          </button>
        )}
        {needsInstagramOAuth ? (
          <a
            href={canManage ? "/api/integrations/instagram/connect" : undefined}
            aria-disabled={!canManage || pending}
            onClick={(event) => { if (!canManage || pending) event.preventDefault(); }}
            className={`btn-primary btn-sm ${!canManage ? "pointer-events-none opacity-50" : ""}`}
            title="Authorize a real Instagram Business or Creator account"
          >
            <Plug className="h-3.5 w-3.5" /> Connect Instagram
          </a>
        ) : status !== "disconnected" && id ? (
          <button
            type="button"
            disabled={pending || !canManage}
            onClick={() => run(() => disconnectAccount(id))}
            className="btn-secondary btn-sm"
            title={canManage ? "Disconnect this account" : "Admins and owners can disconnect accounts"}
          >
            <Unplug className="h-3.5 w-3.5" /> Disconnect
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="btn-secondary btn-sm"
            title="Platform integration is being prepared"
          >
            <Plug className="h-3.5 w-3.5" /> {compact ? "Soon" : "Coming soon"}
          </button>
        )}
      </div>
      {!compact && (
        <p className="text-[10.5px] text-[var(--text-faint)]">
          {PLATFORM_META[platform].name} · last sync {lastSynced ? relativeTime(lastSynced) : "never"}
        </p>
      )}
      {!canManage && !compact && (
        <p className="text-[10.5px] text-amber-600">Read-only role</p>
      )}
    </div>
  );
}
