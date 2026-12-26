# WishMate — Smart Birthday Reminder Platform

WishMate is a private, responsive, production-oriented birthday reminder web application built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB (Mongoose)** on the backend.

## Current Release Notification Scope

- **Active automatic channel:** **Gmail SMTP** (email verification, password reset, test email, and scheduled birthday reminder emails).
- **WhatsApp automatic notifications:** **Disabled** (`WHATSAPP_ENABLED=false`). The isolated WhatsApp module stays ready for a future phase and missing WhatsApp credentials never affect startup or email reminders.
- **Manual WhatsApp birthday wishes:** **Enabled** via `https://wa.me/...` using editable predefined templates (you review and press Send manually in WhatsApp).
- **Browser Push Notifications:** Not implemented (out of scope).
- **No AI APIs / No Redis / No BullMQ / No Docker / No TypeScript.**

## Quick Start (Local)

### 1. Server
```bash
cd server
npm install
copy .env.example .env
# Generate random secrets for JWT_SECRET and CRON_SECRET:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Paste your MongoDB Atlas MONGODB_URI and optional Gmail SMTP credentials into server/.env
npm run seed
npm run dev
```

Without Gmail credentials, set `EMAIL_PROVIDER=console` — verification/reset links print to the server console labelled `SIMULATED`, and reminder emails are marked `skipped` (never `sent`).

### 2. Client
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to `http://localhost:5000`.

## Running Tests & Production Build

```bash
# Backend automated tests (Vitest + Supertest + mongodb-memory-server, mocked providers only)
cd server
npm test

# Frontend production build
cd client
npm run build
```

## Documentation

- [Deployment Guide (Render + Vercel + Atlas)](DEPLOYMENT.md)
- [Detailed Deployment Checklist](docs/DEPLOYMENT.md)
- [REST API Reference](docs/API.md)
- [Future WhatsApp Cloud API Setup Guide](docs/WHATSAPP_SETUP.md)
- [Build Progress](PROGRESS.md)

## Known Limitations

- **Gmail SMTP:** Confirms message acceptance (`sent`), not final inbox delivery. Personal Gmail accounts allow roughly 500 emails/day (WishMate defaults to `GMAIL_DAILY_LIMIT=450` and defers excess reminders). Render's **free tier** blocks outbound SMTP port 465.
- **WhatsApp automatic reminders:** Kept disabled (`WHATSAPP_ENABLED=false`) in this version.
- **Profile Photos:** Stored in MongoDB (max 200 KB JPEG/PNG/WebP, resized in browser) so ephemeral hosts like Render do not lose uploads.
- **Legal Pages:** Privacy Policy, Terms, and Contact pages are starter templates that must be reviewed with your real details before public launch.
