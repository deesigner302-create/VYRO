# VYRO — Instagram real OAuth connector (beta)

This code adds **real Instagram account authorization** through Meta's Instagram API with Instagram Login: OAuth code exchange, long-lived tokens, AES-256-GCM encrypted storage in Neon Postgres, real profile/follower count, manual account sync, local disconnect, and role/workspace protection.

**Not included:** live publishing, scheduled jobs, Instagram inbox/replies, social analytics, other platforms' OAuth. These remain demo and should not be represented as live.

## Step 1: Upload this version to GitHub

Download/unzip this archive, replace the matching files in `deesigner302-create/VYRO` while retaining the directory structure, and commit to `main`. **Do not upload `node_modules`, `.env`, secrets, tokens or passwords.** Back up the previous GitHub version first.

## Step 2: Create Meta app

Open https://developers.facebook.com/apps/ → Create App → **Business** app / Instagram API with Instagram Login. Configure an **Instagram professional account** (Business or Creator). In Meta App Dashboard → Instagram → API setup with Instagram login → Business login settings, find **Instagram App ID** and **Instagram App Secret** (not necessarily your general Facebook App ID/Secret).

In the Meta App dashboard enter this exact Valid OAuth Redirect URI:

`https://vyro-6he4.onrender.com/api/integrations/instagram/callback`

Meta requires an exact match. Update the URI if your live Render domain changes.

For testing your own connected Instagram account, configure the Instagram tester/app roles in Meta. Meta requires **Advanced Access/App Review for accounts not owned/managed by your app roles**. Public VYRO registration alone does not grant Meta API permission.

## Step 3: Render environment variables

Open Render → VYRO → Environment. Keep existing `DATABASE_URL`, `NODE_VERSION`, `VYRO_PUBLIC_PREVIEW=0`, `VYRO_GUEST_DEMO=1`, `VYRO_ENABLE_SIGNUP=1`. Add:

| Key | Value |
| --- | --- |
| `INSTAGRAM_CLIENT_ID` | Instagram App ID from Meta |
| `INSTAGRAM_CLIENT_SECRET` | Instagram App Secret from Meta (keep secret) |
| `INSTAGRAM_REDIRECT_URI` | `https://vyro-6he4.onrender.com/api/integrations/instagram/callback` |
| `VYRO_TOKEN_ENCRYPTION_KEY` | **64 hex characters**, generated with `openssl rand -hex 32` (keep secret) |
| `INSTAGRAM_OAUTH_SCOPES` | `instagram_business_basic` |

**Never** share or commit the secret or encryption key; changing encryption key later makes already-stored tokens unreadable, requiring reconnection.

## Step 4: Rebuild and test

Render → Save, rebuild and deploy. The existing build command `npm install && npm run db:push && npm run build` will add the new `instagram_credentials` table to your Neon database. Free plan remains $0 within limits.

On successful deploy, login to VYRO as real owner/admin → `/integrations` → **Connect Instagram** → approve access in Instagram → verify `Connected (real)` and your handle / follower count. Click Sync to pull updated profile/followers. Disconnect deletes locally stored credentials.

If Meta returns an authorization or redirect error, confirm the correct **Instagram App ID** (not just Meta general App ID), correct tester roles, correct scopes and exact redirect URI. If `instagram=failed`, inspect non-sensitive Render logs for `Instagram OAuth callback failed`.

## Token expiry

Long-lived Instagram access tokens last roughly 60 days. This beta attempts to refresh a valid token during a manual Sync when under 10 days remain and it is older than 25 hours. **There is no background cron**, and a token can expire if unused; reconnect it then. Meta server-to-server exchanges and secrets remain on Render, never the browser.

## Security

- CSRF state cookie (10-minute window), signed-in admin/owner check, workspace-scoped token rows.
- AES-256-GCM encrypted tokens at rest, key supplied only through Render.
- Real app connection does not expose OAuth token to the client.
- Other social buttons remain DEMO. OAuth grants and live publishing are different features.

Official references:
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started
