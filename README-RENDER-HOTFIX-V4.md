# VYRO Render build hotfix v4 (Dec 2026)

This patch addresses the two failures shown in Render:

1. `TS2769` in `src/app/api/billing/paddle/webhook/route.ts`: The Paddle event fields `id`, `customer_id`, and `status` were typed as optional, and Drizzle requires definite strings. The route now validates and narrows immutable local values before using them in SQL inserts/updates. Invalid/missing fields still fail securely.
2. `Interactive prompts require a TTY terminal`: The previous Render build command ran `drizzle-kit push` against Neon. Drizzle can request interactive confirmation for schema changes; Render builds are non-interactive. The build should **not** mutate a production database.

## Apply this patch

- Extract this ZIP and drag the included `src` folder onto **GitHub -> VYRO -> Add file -> Upload files**. Ensure `src/app/api/billing/paddle/webhook/route.ts` keeps the same path. Commit directly to `main`.
- Open Render -> VYRO -> **Settings -> Build & Deploy** (or Build Command). **Change the Build Command** from:
  `npm install && npm run db:push && npm run build`
  to:
  `npm install && npm run build`
- **Start Command stays the same:** `npm run start -- -H 0.0.0.0 -p $PORT`
- Leave the existing `DATABASE_URL`, Free plan, and other environment variables alone.
- Deploy latest commit, then check the new build logs.

## Important database warning

Skipping `db:push` avoids a potentially destructive change during every build. If a feature needs recently added tables (`billing_*`, `instagram_credentials`, etc.), it may not work until those tables are migrated. Because we cannot inspect your actual Neon production schema from this ZIP, we cannot safely supply an automatic migration that guarantees no data loss. Make a Neon branch/backup and apply reviewed SQL migrations separately. **Never add `--force` to `db:push` to bypass this prompt on a database with real user data.**

## Verification

The affected TypeScript file was syntax checked and the archive contents verified. A full Next.js build and end-to-end Neon test were not possible in this environment (npm dependencies could not be fetched); passing production build is not claimed.
