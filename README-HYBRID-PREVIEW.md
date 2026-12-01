# VYRO: public guest demo + private editable accounts (free hosting)

This package is a **beta** built from the supplied VYRO Next.js code. It was statically syntax-checked but **NOT end-to-end tested against your live Render/Neon environment**. Back up the repository before deploying.

## Intended behaviour

- **Unauthenticated visitor**: `/` and `/overview` open the existing seeded read-only demo, in the sample Viewer role. No login required.
- **Registered user**: `/register` creates their own workspace; `/login` establishes an HttpOnly cookie backed by Neon; drafts, scheduling queues, campaigns and other supported internal changes are stored in their own workspace. New personal workspaces start **empty**, not seeded with the shared demo's fake accounts/metrics.
- **Logout**: drops the session, and the public demo remains accessible.
- **Unimplemented**: real Facebook/Instagram/TikTok/YouTube/LinkedIn OAuth, cross-platform publishing, background jobs to publish at schedule time, real inbox sync, real analytics ingestion, billing, verified email, reset password, abuse controls. "Publish" is only a demo status change.

## Updating your existing free Render deployment

1. Back up the GitHub VYRO repository/branch. Extract this ZIP and commit **all its extracted contents** at the existing repo root (not the ZIP itself; preserve `src/` folders). New files are in `src/app/register/` and this README; existing login and auth files must **replace** older files.
2. Go to Render > your VYRO service > Environment. Keep your existing `DATABASE_URL` secret and `NODE_VERSION=22.16.0`. Use exactly:

```
VYRO_PUBLIC_PREVIEW=0
VYRO_GUEST_DEMO=1
VYRO_ENABLE_SIGNUP=1
```

3. For **invite-only early testing**, strongly recommended: create a `VYRO_SIGNUP_ACCESS_CODE` secret with a long random value and share it only with testers; never put secrets in GitHub. Remove this only after signup abuse controls are implemented if you want truly open public registration.
4. Keep `npm install && npm run db:push && npm run build` as the Render build command and `npm run start -- -H 0.0.0.0 -p $PORT` as the start command. Keep the existing Free plan. Choose **Save, rebuild, and deploy** after changing environment variables (not just restart).
5. Verify `/overview` without login, `/register` with new email/password, `/login`, `/studio` save draft, `/queue`, `/logout` via profile menu; verify two accounts see different workspaces. If anything fails, check Render deployment/runtime logs.

## Security caveats

- The original shared owner access has been disabled for editable mode. Do NOT merely set `VYRO_PUBLIC_PREVIEW=0` on the OLD version: it may grant owner access to anonymous users via its fallback.
- This beta's open registration has no email verification, anti-spam/rate limiting or password recovery. Invite code recommended.
- Do not use it for sensitive customer data yet. Existing sample users still exist in Neon, but demo credentials cannot sign in on the new app.
- A Render Free instance sleeps on inactivity and may be slow to wake. Neon free quotas also apply. No paid plan is required for testing within free limits.
