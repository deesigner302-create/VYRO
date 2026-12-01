# VYRO: production SaaS roadmap and billing foundation (2026-12-01)

## Honest status
This ZIP is a **working-code foundation**, not a fully launched SaaS. We added Paddle API checkout, Paddle-signed webhook subscription state, a billing/customer portal link and removal of fake plan upgrades. The previous Instagram OAuth/profile sync beta is retained. No real Meta app, Paddle account, card processing or production scheduled social publishing has been authorized/tested by this ZIP.

### Implemented in source
- Sign-up/login with isolated workspaces and roles (existing beta), Neon DB, guest read-only demo.
- Instagram OAuth/profile and follower sync, encrypted credentials (existing beta); **not real posting**.
- Paddle sandbox and live API client. **Sandbox by default**.
- Owner-initiated API transactions with product price IDs; Paddle-hosted checkout URL.
- Webhook raw-body HMAC-SHA256 verification + timestamp/replay check, idempotent event storage, order/timestamp protection, plan activation on verified subscription events only.
- Paddle customer portal for invoices, card updates, cancellation.
- Fake UI billing and fake plan-changing server action disabled.

### Before uploading to GitHub
1. Back up your repository and Neon DB. This replaces previous VYRO app source; do not mix folders from different ZIPs.
2. Extract this ZIP and upload all contents in the GitHub repository root. Keep `src/` structure. Never commit `.env`, Neon connection strings or provider secrets.
3. Render: **keep existing DATABASE_URL, VYRO_PUBLIC_PREVIEW=0, VYRO_GUEST_DEMO=1, VYRO_ENABLE_SIGNUP=1, NODE_VERSION**, and existing Instagram vars.
4. Add **PADDLE_ENVIRONMENT=sandbox** (never switch to live before live approval), **PADDLE_API_KEY**, **PADDLE_PRICE_ID_PRO**, **PADDLE_PRICE_ID_AGENCY**, **PADDLE_WEBHOOK_SECRET**, **NEXT_PUBLIC_PADDLE_CLIENT_TOKEN** (all from your OWN Paddle sandbox). Prices are products you define in Paddle; no imaginary prices hardcoded into app.
5. Paddle sandbox: create recurring Pro/Agency products and Prices. Set **default payment link** to `https://vyro-6he4.onrender.com/checkout` after Paddle approves that domain; Paddle API transactions return a checkout URL to this page. The Next.js `/checkout` page loads Paddle.js v2 and uses `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` (Paddle CLIENT token is public, unlike the server API key). Register webhook notification destination:
   `https://vyro-6he4.onrender.com/api/billing/paddle/webhook`
   Subscribe at least `subscription.created`, `subscription.updated`, `subscription.activated`, `subscription.trialing`, `subscription.past_due`, `subscription.paused`, `subscription.resumed`, `subscription.canceled`.
6. Render: Save/Rebuild/Deploy. Existing `npm run db:push` adds three tables. Use a **separate Neon test branch** before doing this on your existing production database; schema push is not a substitute for reviewed migrations.
7. Sign in as owner, Settings → Billing. Test Paddle sandbox checkout, verified webhook status, portal/invoices. Billing must NEVER show a paid plan before receipt of a signed webhook.

### Remaining launch blockers
- Implement and test plan limits/feature entitlements BEFORE real transactions (current app shows the billing status but does not gate all premium actions).
- Connect real publishing endpoints per platform with permission reviews and approved API scopes, real media hosting, retries, rate limiting, webhook sync, background queue/cron; use human-confirmed publish for early beta.
- In particular Instagram: Instagram professional account, Meta developer app, publishing scope, approved media URL, content container and media publish flow. The current Instagram integration only authorizes and syncs account data.
- Additional Facebook, TikTok, LinkedIn, YouTube developer apps, OAuth, review and API approvals; current corresponding demo buttons are NOT real.
- Auth hardening: email verification, password reset, MFA, abuse/rate limits, session activity audit, refresh of social tokens, connected account secrets rotation.
- Production engineering: background worker, object storage, backups/restore tests, usage limits, tenant security audit, error monitoring, DPA/privacy policy, terms/refunds, compliance and support.
- Render Free sleeps when idle, is not reliable for exact-time scheduled social publishing. Paid infrastructure and payment transaction fees will apply for real SaaS operations.

### API endpoints implemented
- **POST** `/api/billing/paddle/webhook`: Paddle only, signed payload.
- `Settings → Billing`: owner checkout & billing portal buttons. Client never receives Paddle API credentials.

### Security notes
- Never set live credentials until completed sandbox testing and domain/merchant approval.
- Do not grant paid plans based on redirect URLs or webhook JSON without verifying signatures; our code verifies Paddle HMAC and checks subscription matches a backend-created checkout intent.
- For seller location, check provider onboarding. Stripe may not serve Pakistan-registered businesses; Paddle is an alternative subject to acceptance.
- Billing webhooks are replay-protected, deduplicated, and fail closed on unrecognized price IDs, which allows Paddle to retry.

## Official references
https://developer.paddle.com/build/transactions/create-transaction
https://developer.paddle.com/webhooks/about/signature-verification
https://developer.paddle.com/build/subscriptions/provision-access-webhooks
https://developer.paddle.com/build/customers/integrate-customer-portal
https://www.paddle.com/billing/pakistan
https://render.com/docs/free
