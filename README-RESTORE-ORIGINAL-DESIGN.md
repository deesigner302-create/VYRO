# VYRO — restore original UI + fix Settings/sidebar

This patch is based on the last VYRO Premium build-fix v4 package, but **restores the original dashboard layout** used before the premium redesign.

## Changes

- The original overview dashboard structure (KPI cards, analytics, upcoming posts, team, etc.) is back. The replacement full-screen onboarding hero and three oversized cards have been removed.
- Light mode colors match the earlier VYRO design (`#f7f7fa` page, `#20212b` text, `#635bdb` accent). Dark mode and theme switch are retained.
- The original compact desktop sidebar now has a visible **Expand sidebar** arrow even while collapsed. Collapsed/expanded preference is still stored locally.
- The Settings page checks if the new billing table exists before reading from it. If it is missing, Profile/Workspace/Team/Appearance can still render; the Billing tab displays a setup-required message and disables payment buttons.
- No environment variable changes; existing authentication, database records, integrations and code fixes stay in place. Does not run risky Drizzle database changes.

## Deploy only the patch

1. Back up GitHub `main` branch. Unzip `VYRO-original-design-SETTINGS-SIDEBAR-HOTFIX.zip`.
2. GitHub repository > Add file > Upload files > drag **`src` folder** so that paths remain `src/components/app-shell.tsx`, `src/app/(app)/settings/page.tsx`, etc. Commit to `main`.
3. Render build command remains `npm install && npm run build`. Deploy latest commit.
4. Test `/overview`, `/settings?tab=profile`, `/settings?tab=billing` and collapsed -> expanded sidebar in Light and Dark themes.

## Why Settings crashed

Most likely your Neon database is missing `billing_subscriptions`: the feature was added to code, then `db:push` was removed from Render's build to avoid an interactive prompt. Only the error page was visible in your screenshot, not the underlying server stack trace. This patch fixes that probable missing-table case, but if Settings still errors, please inspect Render runtime logs for the exact exception.

## Important

This is a code patch, **not** a live deployment. The patch was syntax parsed but not full built against installed dependencies, and your private Neon environment cannot be tested here. No real social posting or billing is enabled by this patch.
