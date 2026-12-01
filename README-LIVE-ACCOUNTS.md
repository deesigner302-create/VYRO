# VYRO Editable Accounts Beta — free Render + Neon

## Why the original deployment was read-only

`VYRO_PUBLIC_PREVIEW=1` intentionally selected a shared Viewer session and denied all server writes. The public-preview package is **not broken**; its behavior was designed to be read-only to avoid exposing shared owner access.

## What this updated package actually adds

- Real account registration with unique email and 12+-character password.
- Account sign-in, 14-day HttpOnly session cookies, sign-out.
- Each new user owns a separate workspace in PostgreSQL.
- Existing draft, planner, campaign, media, inbox simulation, and settings actions are enabled for authorized signed-in users and backed by the database, subject to original app logic.
- Demo Owner route and demo fallback are disabled in editable mode. Existing seeded, shared demo logins are blocked.
- Media downloads now verify workspace membership.
- Insecure teammate invitation (previously issued a known shared password) is disabled until a proper invitation flow is developed.
- Public-preview banner text corrected. Demo mode `VYRO_PUBLIC_PREVIEW=1` remains available separately.

## Update an EXISTING Render service

1. Extract this package locally and upload its **contents** to the existing GitHub VYRO repository, replacing modified files and adding `src/app/register/` and `README-LIVE-ACCOUNTS.md`. Keep all `src/` paths intact. If Github's web uploader refuses overwriting same-named files, use GitHub Desktop or Git CLI to commit the updated extracted project.
2. In Render > VYRO service > Environment, use:

```
DATABASE_URL=<your existing Neon secret; do not paste it in GitHub>
VYRO_PUBLIC_PREVIEW=0
VYRO_ENABLE_SIGNUP=1
NODE_VERSION=22.16.0
# Optional but strongly recommended to prevent bots filling a free database:
# VYRO_SIGNUP_ACCESS_CODE=<unique long invite code kept private>
```

3. Keep current **Build Command** `npm install && npm run db:push && npm run build` and **Start Command** `npm run start -- -H 0.0.0.0 -p $PORT`; remain on Free ($0/month).
4. Deploy latest commit; visit `/register`, create an account, sign in with the registered email/password, use `/overview` and `/studio` to save a draft. New workspaces start empty; the sample data previously stored in the shared demo workspace is not copied to personal workspaces.
5. Test login, logout, private data isolation with two accounts, and scheduling before sharing broadly. Use a separate database for real users. Rotate any leaked secrets.

## Important limitations / security warnings

This is a **functional demo/beta**, not a production SaaS. This ZIP was prepared from supplied source code and **has not been verified with a real Neon database or cloud deployment**. Public self-registration lacks verified email, password reset, abuse prevention / CAPTCHA / durable rate limits, account deletion, and production privacy controls. If setting `VYRO_ENABLE_SIGNUP=1` on a public service, an optional `VYRO_SIGNUP_ACCESS_CODE` is recommended to reduce malicious registrations. Do not store confidential customer data yet.

Platform OAuth connections, live publishing, background workers for scheduled posts, real inbox sync, analytics API imports, emails, and subscriptions are **not implemented** in the supplied code. Those require independent integration and credentials. Changing environment variables cannot enable those external platform capabilities.

The database already contains original demo users with well-known passwords. This patch blocks their sign-in but does not delete them. Keep that database for testing only, or provision a separate Neon database for real users.
