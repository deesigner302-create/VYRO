# VYRO Social Media Platform — public live preview

This project is a Next.js App Router (v16) application backed by PostgreSQL (Drizzle ORM). It requires a **server** and a **Postgres database**, not static HTML hosting.

## Public preview behavior

Set `VYRO_PUBLIC_PREVIEW=1`. Every visitor gets the sample workspace as a **read-only viewer**, without signing in. The main route `/` takes the visitor to `/overview`. All server actions using the central `authorize()` handler deny mutation in preview mode, even if a visitor has an old owner session cookie. The one-click demo login route does not create privileged sessions in preview mode. A new database should be used for the public preview, not a private production database.

**This is a product demonstration**: social platform integrations, scheduled posting, and inbox replies are simulated (as stated in the existing app). It is not a connected social-publishing service.

## FREE deployment (recommended when you want no charges)

**Use `README-FREE-HOSTING.md` for Render Free + Neon Free.** The Railway instructions below are an alternative, not the recommended free option. Railway pricing and trial terms may change.

## Deploy with Railway + PostgreSQL (alternative; check charges)

1. Unzip the project and upload the whole folder to a new **GitHub repository** (no `.env` file). Verify `package.json` is at the repository root.
2. At railway.com, create a new project and deploy that GitHub repository as a **web service**.
3. Within the same Railway project, select **+ New → Database → PostgreSQL**.
4. In the Next.js service's **Variables**, add a **reference variable** named `DATABASE_URL` pointing to the PostgreSQL service's `DATABASE_URL`. Add `VYRO_PUBLIC_PREVIEW=1`.
5. In the web service settings, configure the **Pre-deploy Command** as `npm run db:push` (on first provisioned database, applies Drizzle schema). Because this project has no versioned migrations, treat `push` as a demo provisioning mechanism; use reviewed migrations for production schema changes.
6. Use **Build Command:** `npm run build` and **Start Command:** `npm run start` (when autodetection doesn't already configure them). Set the health endpoint to `/api/health` if the host offers health checks.
7. Deploy/redeploy, then visit Railway's generated public domain. `/overview` should render demo content. `/api/health` should respond with `{"ok":true}` when connected to the database.
8. Share the public Railway URL; nobody needs a password. You may later add your own domain under Railway's domain settings.

Railway's official updated guide: https://railway.com/guides/nextjs

## Local development (requires your own PostgreSQL instance)

```bash
npm install
cp .env.example .env
# Edit DATABASE_URL to match your own PostgreSQL server.
npm run db:push
npm run dev
# open http://localhost:3000
```

`/api/health` verifies PostgreSQL connectivity. The app seeds example data on first request once tables exist.

## Switch away from the public demo

On a separate, private deployment, set `VYRO_PUBLIC_PREVIEW=0`, rotate/remove the hard-coded demo credentials, and implement individual accounts and secure integrations before handling real customer data. Never use the public preview's sample workspace and credentials as a production authentication scheme.

## Important limitations

- The attached project does **not** include a public URL or external hosting account; you must deploy to your account to create one.
- A shared preview uses one sample dataset for all visitors. Any feature that calls a server action to mutate data is blocked, even if its button is still visible.
- Social accounts/inbox/publishing use simulated demo behavior; they are not real integrations.
- App verification in the sandbox was limited to source inspection; this package has not been deployed or integration-tested against a cloud PostgreSQL instance.
