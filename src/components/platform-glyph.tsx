import type { Platform } from "@/db/schema";

type GlyphProps = { className?: string; color?: string };

export function PlatformGlyph({ platform, className = "h-4 w-4" }: GlyphProps & { platform: Platform }) {
  switch (platform) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="12" cy="12" r="4.1" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="16.9" cy="7.1" r="1.25" fill="currentColor" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <circle cx="12" cy="12" r="8.9" stroke="currentColor" strokeWidth="1.9" />
          <path d="M14.6 8.4h-1.3c-.8 0-1.3.5-1.3 1.3V21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M9.8 12.4h4.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <path
            d="M13.7 3.5v10.2a3.9 3.9 0 1 1-3.9-3.9h.6"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.7 3.6c.5 2.1 2.1 3.7 4.3 3.9"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <rect x="2.4" y="5.4" width="19.2" height="13.2" rx="4.2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M10.4 9.2l4.8 2.8-4.8 2.8V9.2z" fill="currentColor" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="4.4" stroke="currentColor" strokeWidth="1.9" />
          <path d="M7.6 10.4v6.2M7.6 7.6v.1" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <path
            d="M11.6 16.6v-6.2M11.6 12.9c0-1.5 1-2.5 2.4-2.5s2.4 1 2.4 2.5v3.7"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return null;
  }
}
