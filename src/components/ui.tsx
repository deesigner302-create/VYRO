import type { ReactNode } from "react";
import { Clock, type LucideIcon } from "lucide-react";
import type { Platform } from "@/db/schema";
import { PLATFORM_META, POST_STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { PlatformGlyph } from "./platform-glyph";

export function PlatformIcon({
  platform,
  size = "md",
  className,
  muted = false,
}: {
  platform: Platform;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  muted?: boolean;
}) {
  const meta = PLATFORM_META[platform];
  const dims = {
    xs: "h-5 w-5 rounded-md",
    sm: "h-7 w-7 rounded-lg",
    md: "h-9 w-9 rounded-xl",
    lg: "h-11 w-11 rounded-xl",
  }[size];
  const iconSize = { xs: "h-3 w-3", sm: "h-3.5 w-3.5", md: "h-4.5 w-4.5", lg: "h-5 w-5" }[size];
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center", dims, className)}
      style={{ backgroundColor: muted ? "#f4f3f9" : meta.tint, color: muted ? "#858797" : meta.color }}
      aria-hidden
    >
      <PlatformGlyph platform={platform} className={iconSize} />
    </span>
  );
}

export function StatusBadge({ status, className }: { status: keyof typeof POST_STATUS_META; className?: string }) {
  const meta = POST_STATUS_META[status];
  return (
    <span className={cn("badge", meta.className, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function Badge({
  children,
  className,
  tone = "neutral",
}: {
  children: ReactNode;
  className?: string;
  tone?: "neutral" | "violet" | "success" | "warning" | "danger";
}) {
  const tones = {
    neutral: "border-[#e9e9f0] bg-[#fafafc] text-[#5f6172]",
    violet: "border-[#e0daff] bg-[#f4f2ff] text-[#544bbd]",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-700",
    danger: "border-rose-200 bg-rose-50 text-rose-700",
  };
  return <span className={cn("badge", tones[tone], className)}>{children}</span>;
}

export function DemoBadge({ label = "Demo data", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-[#e0daff] bg-[#f4f2ff] px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#6a5fe0]",
        className,
      )}
      title="This sample workspace is populated with fictional demo records, not live platform data."
    >
      {label}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {eyebrow}
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#20212b] sm:text-[26px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-[#858797]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}) {
  return <Tag className={cn("card", className)}>{children}</Tag>;
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 px-5 pt-5", className)}>
      <div className="min-w-0">
        <h2 className="text-[14.5px] font-semibold tracking-[-0.01em] text-[#20212b]">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[12px] text-[#858797]">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Clock,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e9e9f0] bg-[#fafafc] text-[#a2a4b3]">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-[13.5px] font-semibold text-[#20212b]">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-[#858797]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Avatar({
  name,
  color = "#635BDB",
  size = "md",
  className,
}: {
  name: string;
  color?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const dims = { sm: "h-6 w-6 text-[10px]", md: "h-8 w-8 text-[11.5px]", lg: "h-10 w-10 text-[13px]" }[size];
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", dims, className)}
      style={{ background: `linear-gradient(140deg, ${color} 0%, ${color}cc 100%)` }}
    >
      {initials || "?"}
    </span>
  );
}

export function Progress({ value, tone = "violet" }: { value: number; tone?: "violet" | "green" | "amber" }) {
  const colors = { violet: "bg-[#635bdb]", green: "bg-emerald-500", amber: "bg-amber-500" };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f6]">
      <div className={cn("h-full rounded-full transition-all", colors[tone])} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function PlatformDots({ platforms }: { platforms: Platform[] }) {
  return (
    <div className="flex items-center -space-x-1">
      {platforms.slice(0, 5).map((platform) => (
        <span key={platform} className="rounded-full border-2 border-white">
          <PlatformIcon platform={platform} size="xs" />
        </span>
      ))}
    </div>
  );
}
