# VYRO — $0 public demo hosting (Render Free + Neon Free)

This is a **public, read-only demonstration** of the existing VYRO Next.js app. Visitors can browse the sample workspace but cannot save changes. Social platform integrations, posting, and inbox activity are **simulated**, not connected to real social accounts.

The provided app is **not a static HTML site**: it needs a running Next.js server and PostgreSQL. Do not upload it to GitHub Pages as-is.

## What costs $0?

- **GitHub Free** stores the source code.
- **Neon Free** stores the demo PostgreSQL database. Use Neon **Free**, not a trial or paid plan.
- **Render Free Web Service** runs the Next.js server and gives a `*.onrender.com` URL.

Render's free web service **sleeps after 15 minutes idle**, and the next visit can take about a minute to start. Free allowances apply, and exhausted monthly quotas may pause a service. **Do not add a payment method or upgrade** if you require absolutely no charges. **Do not use Render's free PostgreSQL** for this purpose: it expires after 30 days. Use **Neon Free** instead.

Official information (checked December 1, 2026):
- Render free limits: https://render.com/docs/free
- Render getting started: https://render.com/docs/your-first-deploy
- Neon free plan: https://neon.com/pricing

## Step 1 — Create your free PostgreSQL database

1. Go to https://console.neon.tech and sign up or sign in.
2. Create a **Free** project named `vyro-public-demo`.
3. In the project dashboard, copy its PostgreSQL connection string. It begins with `postgresql://` and typically includes `sslmode=require`.
4. **Keep the database password secret.** Do not put it in GitHub, screenshots, or chat messages.

## Step 2 — Upload source to GitHub

1. Extract the ZIP archive, then create a new **GitHub** repository (private is fine if you connect it to Render).
2. Upload the **contents** of the extracted folder so `package.json` and `render.yaml` are at repository root.
3. Do **not** upload any `.env` file or a Neon password. `.env.example` contains placeholders only.

## Step 3 — Launch on Render Free

1. Sign up at https://dashboard.render.com.
2. Select **New → Web Service**, then connect your GitHub repository.
3. Select **Free** instance type. The `render.yaml` file is an optional Blueprint configuration; manual Web Service setup works too.
4. Configure:
   - **Language:** Node
   - **Build Command:** `npm install && npm run db:push && npm run build`
   - **Start Command:** `npm run start -- -H 0.0.0.0 -p $PORT`
   - **Environment**:
     - `DATABASE_URL` = the secret Neon connection string from Step 1
     - `VYRO_PUBLIC_PREVIEW` = `1`
     - `NODE_VERSION` = `22.16.0`
5. Deploy. The **build command creates the Drizzle database tables** in the empty demo database. The app seeds its own demo workspace at first request.
6. Render assigns a URL similar to `https://vyro-public-demo.onrender.com` (actual name is assigned by Render; do **not** assume that sample URL exists).
7. Open `/overview` to test. Open `/api/health` — it should return `{ "ok": true }` after the database connection is working.
8. Verify the demo is **read-only**, and share the actual Render URL publicly.

## Common issues

- **`DATABASE_URL is required`**: add the Neon URL to Render's Environment variables and redeploy.
- **`relation ... does not exist`**: the `db:push` step did not run successfully. Check Render build logs and retry; make sure the database URL is correct.
- **App is slow on first visit**: expected Render Free cold start (after 15 minutes idle).
- **Connection fails / SSL error**: use the connection string provided by Neon; preserve `sslmode=require` if it is included.
- **Node version issue**: specify `NODE_VERSION=22.16.0` in Render's environment.
- **Render services suspended**: check free limits in Render dashboard. Do not add payment details or upgrade unless you decide you are okay with costs.

## Alternative — Vercel Hobby + Neon Free

Vercel Hobby is free for **personal, non-commercial** projects only. If VYRO is a client, business, or promotional product, do **not** assume Hobby use complies with Vercel's rules. Render Free is the straightforward free web-service option for this demonstration, but it sleeps on idle.

## Important security notes

- `VYRO_PUBLIC_PREVIEW=1` makes visitors read-only. Do not set `0` for a public site with the existing demo accounts.
- Use a **new Neon database with example data only**. Never expose a private production database.
- No real social accounts, OAuth credentials, email credentials, or personal data should be inserted into this public demo.
- This code has **not** been tested against a real Render + Neon deployment here; confirm the build logs and public URL after deploying.
