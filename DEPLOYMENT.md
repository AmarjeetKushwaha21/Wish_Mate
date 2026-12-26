# WishMate Deployment Guide (Render + Vercel + MongoDB Atlas)

Current version scope: **Gmail SMTP is the only active automatic notification channel.** WhatsApp automatic notifications stay disabled (`WHATSAPP_ENABLED=false`). No Browser Push Notifications are used.

For the full checklist including optional future WhatsApp Cloud API setup, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/WHATSAPP_SETUP.md](docs/WHATSAPP_SETUP.md).

## 1. Pre-Deploy Checklist
- Backend tests pass (`cd server && npm test`).
- Frontend build passes (`cd client && npm run build`).
- `.env` files are **never** committed (`git ls-files` shows only `.env.example`).
- Strong random values generated for `JWT_SECRET` (64 hex chars) and `CRON_SECRET` (64 hex chars).
- Legal pages (Privacy, Terms, Contact) updated with your real details.

## 2. MongoDB Atlas
1. Create a cluster at https://www.mongodb.com/atlas.
2. Add a database user with a strong password.
3. Configure Network Access (Render outbound IPs, or `0.0.0.0/0` with a strong password if dynamic).
4. Copy the connection string and add database name `wishmate` before `?`.

## 3. Backend on Render
You can use the included [render.yaml](render.yaml) Blueprint or create a Web Service manually:
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Node Version:** `>=20.0.0` (declared in `server/package.json` `engines`)

Required environment variables on Render:
- `NODE_ENV=production`
- `CLIENT_URL=https://YOUR-VERCEL-APP.vercel.app` (comma-separate multiple allowed origins if needed)
- `MONGODB_URI=<your Atlas URI>`
- `JWT_SECRET=<generated 64-char hex>`
- `CRON_SECRET=<generated 64-char hex>`
- `EMAIL_PROVIDER=gmail`
- `GMAIL_USER=<your Gmail address>`
- `GMAIL_APP_PASSWORD=<16-character Google App Password>`
- `GMAIL_DAILY_LIMIT=450`
- `WHATSAPP_ENABLED=false` (leave all `WHATSAPP_*` secrets empty in this version)

> **Important Gmail SMTP Warning:** Render's **free plan blocks outbound SMTP ports (including 465)**. For live Gmail SMTP sending on Render, upgrade to a **paid Render instance**, or add an HTTPS email API provider (such as Brevo) in a future release.

After the database is live, run the template seed once from your PC against your Atlas URI:
```bash
cd server
npm run seed
```

## 4. Frontend on Vercel
1. Edit [client/vercel.json](client/vercel.json) and replace `https://YOUR-RENDER-BACKEND.onrender.com` with your Render service URL.
2. Commit and push to your private GitHub repo.
3. Import the repo into Vercel with **Root Directory:** `client` (framework: Vite).
4. Leave `VITE_API_BASE_URL` **empty** so `/api/*` stays same-origin through Vercel's rewrite (required for `httpOnly`, `SameSite=Lax` cookies).
5. Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) are preconfigured in `client/vercel.json`.

## 5. External Cron Scheduler (Sleep Protection)
Free Render services sleep after 15 minutes idle, which pauses `node-cron`. Add a recurring job every **10 minutes** at https://cron-job.org:
- **Method:** `POST`
- **URL:** `https://YOUR-RENDER-BACKEND.onrender.com/api/internal/run-reminders`
- **Header:** `x-cron-secret: <your CRON_SECRET>`

The endpoint responds `202 Accepted` immediately and processes due reminders asynchronously with atomic locking and unique idempotency keys.

## 6. Post-Deploy Verification
1. Open `https://YOUR-RENDER-BACKEND.onrender.com/api/health` and confirm `status: "ok"` and `db: "connected"`.
2. Register two separate test accounts on Vercel and confirm complete user data isolation.
3. Open **Settings → Email Notifications**, verify your email address, and click **Send Test Email**.
4. Confirm a scheduled birthday reminder email arrives for a birthday set to today in your timezone (`Asia/Kolkata`).
5. Confirm **Settings → WhatsApp Notifications** shows `Not Configured` / disabled and does **not** interfere with email or core features.
