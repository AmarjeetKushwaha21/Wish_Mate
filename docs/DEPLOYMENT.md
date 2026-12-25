# WishMate Deployment Guide

Recommended architecture:
- **Database:** MongoDB Atlas
- **Backend:** Render (Web Service, root dir `server`)
- **Frontend:** Vercel (root dir `client`)
- **External Cron Trigger:** https://cron-job.org (for free-tier Render services that sleep)

---

## 1. MongoDB Atlas
1. Create a free cluster at https://www.mongodb.com/atlas.
2. **Database Access:** Create a database user with a strong random password.
3. **Network Access:** Add Render's outbound IPs (or `0.0.0.0/0` with a strong password if dynamic).
4. Copy the connection string and add database name `wishmate` before `?`.

## 2. Backend on Render
1. Push your repository to a **private** GitHub repo. Verify `.env` is **not** tracked (`git ls-files | findstr .env`).
2. In Render, click **New → Web Service** and connect your repo.
3. Configure:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add environment variables from `server/.env.example`:
   - `NODE_ENV=production`
   - `CLIENT_URL=https://YOUR-VERCEL-APP.vercel.app`
   - `MONGODB_URI=<your Atlas URI>`
   - `JWT_SECRET=<random 64-char hex>`
   - `CRON_SECRET=<random 64-char hex>`
   - Email vars (`EMAIL_PROVIDER=gmail`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `GMAIL_DAILY_LIMIT=450`)
   - WhatsApp vars (leave `WHATSAPP_ENABLED=false` until Meta setup is ready; see [WHATSAPP_SETUP.md](WHATSAPP_SETUP.md))
5. Run the wish template seed once from your PC against your Atlas URI:
   ```bash
   cd server
   npm run seed
   ```

> **Gmail SMTP Note:** Render's free plan blocks outbound SMTP ports (including 465). Use a paid Render instance for Gmail SMTP, or add an HTTP email API provider later.

## 3. Frontend on Vercel
1. Edit `client/vercel.json` and replace `https://YOUR-RENDER-BACKEND.onrender.com` with your actual Render backend URL.
2. Commit and push the change.
3. Import the repo into Vercel with **Root Directory:** `client`.
4. Leave `VITE_API_BASE_URL` empty so requests go through Vercel's `/api/*` rewrite, keeping session cookies **same-origin**.

## 4. External Cron Job (Render Sleep Protection)
Create a job every **10 minutes** at https://cron-job.org:
- **Method:** `POST`
- **URL:** `https://YOUR-RENDER-BACKEND.onrender.com/api/internal/run-reminders`
- **Header:** `x-cron-secret: <your CRON_SECRET>`

The endpoint responds `202 Accepted` immediately and processes pending jobs asynchronously with atomic locking and idempotency keys.

## 5. Post-Deploy Verification
- Visit `/api/health` on your backend (`status: "ok"`, `db: "connected"`).
- Register two test accounts on Vercel and verify complete data isolation.
- Configure Meta webhook URL (`https://YOUR-RENDER-BACKEND.onrender.com/api/webhooks/whatsapp`) if enabling WhatsApp.
