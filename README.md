# WishMate — Smart Birthday Reminder Platform

WishMate is a private, responsive, production-oriented birthday reminder web application built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB (Mongoose)** on the backend.

- **No AI APIs or AI-generated wishes** — uses editable predefined templates (English, Hindi, Hinglish).
- **No Redis, BullMQ, Docker, or TypeScript** — uses a MongoDB-backed job queue + `node-cron` + optional external cron endpoint.
- **Strictly separated notification channels** — Email (Gmail SMTP) and personal WhatsApp (official Meta Cloud API) live in independent modules. Missing credentials never crash or block the app.
- **Owner-only automated WhatsApp reminders** — automated reminders go strictly to the logged-in account owner's opted-in WhatsApp number, never to birthday contacts.

## Quick Start (Local)

### 1. Server
```bash
cd server
npm install
copy .env.example .env
# Generate random secrets for JWT_SECRET and CRON_SECRET:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Paste your MongoDB Atlas MONGODB_URI into server/.env
npm run seed
npm run dev
```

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

# Frontend build check
cd client
npm run build
```

## Documentation

- [WhatsApp Cloud API Setup Guide](docs/WHATSAPP_SETUP.md)
- [Deployment Guide (Render + Vercel + Atlas)](docs/DEPLOYMENT.md)
- [REST API Reference](docs/API.md)
- [Build Progress](PROGRESS.md)

## Known Limitations

- **Gmail SMTP:** Confirms message acceptance (`sent`), not final inbox delivery. Personal Gmail accounts allow roughly 500 emails/day (WishMate defaults to `GMAIL_DAILY_LIMIT=450` and defers excess reminders). Render's free tier blocks outbound SMTP.
- **Meta WhatsApp Cloud API:** Test Mode only delivers to up to 5 manually allowed recipient numbers. Production messaging requires Meta Business verification, an approved `wishmate_reminder` template, a dedicated phone number, and a valid payment method.
- **Profile Photos:** Stored directly in MongoDB (max 200 KB JPEG/PNG/WebP, resized in browser) so ephemeral hosts like Render don't lose uploads.
- **Legal Pages:** Privacy Policy, Terms, and Contact pages are starter templates and must be reviewed with your real details before public launch.
