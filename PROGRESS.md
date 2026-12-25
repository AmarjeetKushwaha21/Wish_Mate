# WishMate Build Progress

- [x] **Phase 1:** Project setup, design system (light + dark mode), responsive layouts (375px bottom bar / 1280px sidebar), Landing & static pages, Auth UI.
- [x] **Phase 2:** MongoDB models & indexes, Auth (bcrypt + httpOnly JWT cookie + CSRF Origin check + single-use tokens), Birthday CRUD, Dashboard, Calendar (Month/Week/Year).
- [x] **Phase 3:** Notification channel registry, isolated Gmail SMTP / console (SIMULATED) email channel, `luxon` date/leap/timezone/quiet-hours math, MongoDB-backed job scheduler (`node-cron` + `/api/internal/run-reminders`), Notification History, Email Notifications settings page.
- [x] **Phase 4:** Isolated official Meta WhatsApp Cloud API personal reminder channel (`channels/whatsapp/`), Settings → WhatsApp Notifications page (`+91` default, E.164, explicit consent + timestamp + revoke, test button, setup guide), Webhook verification + HMAC-SHA256 delivery statuses + `STOP` opt-out revocation.
- [x] **Phase 5:** Predefined English/Hindi/Hinglish wish templates + seed script, manual `wa.me` composer, CSV import (preview, errors, duplicate warnings, never overwrite) & formula-safe CSV/ICS exports, profile photo resize, data export, password-confirmed account deletion.
- [x] **Phase 6 (Automated):** Backend Vitest suite (`4/4` files, `15/15` tests passed with mocked providers), frontend production build (`vite build` succeeded), channel isolation + secret scan clean, empty-credentials startup & Vite `/api/health` proxy verified, docs completed, Git commit created.
- [ ] **Manual Browser Verification (375px / 1280px):** Automated Chrome DevTools check could not connect because Chrome remote debugging (`DevToolsActivePort`) is not enabled on this machine. Please test visually after enabling remote debugging or opening `http://localhost:5173`.

## Pending Manual Steps (User)
- Create MongoDB Atlas cluster and copy `server/.env.example` → `server/.env`, then set `MONGODB_URI`, `JWT_SECRET`, and `CRON_SECRET`.
- Configure Gmail App Password (`EMAIL_PROVIDER=gmail`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`) and verify one real test email.
- Configure Meta Developer App, WhatsApp Cloud API credentials, approve `wishmate_reminder` template, set up webhook, and verify one real authorized test WhatsApp notification.
- Update `client/vercel.json` with your Render backend URL before deploying to Vercel.
- Review Privacy Policy, Terms, and Contact legal template text before public launch.
