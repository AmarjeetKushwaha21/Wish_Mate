# WishMate REST API Reference

Base URL: `/api` (proxied in dev via Vite and rewritten in prod via `client/vercel.json`).

## Health
- `GET /api/health` — Public health status (`status`, `db`, `timezone`).

## Auth (`/api/auth`)
- `POST /api/auth/register` — Create account, sets `httpOnly` `SameSite=Lax` cookie.
- `POST /api/auth/login` — Authenticate (`rememberMe` extends cookie TTL to 30d).
- `POST /api/auth/logout` — Clear session cookie.
- `GET /api/auth/me` — Current authenticated user profile.
- `POST /api/auth/forgot-password` — Neutral response; creates single-use reset token.
- `POST /api/auth/reset-password` — Consume single-use token and update password.
- `POST /api/auth/verify-email` — Consume single-use verification token.

## Birthdays (`/api/birthdays`, auth required, `userId`-isolated)
- `GET /api/birthdays` — Search, filter, sort, paginate.
- `POST /api/birthdays` — Create birthday (validates date/leap year/phone/photo).
- `GET /api/birthdays/import/sample` — Download sample CSV.
- `POST /api/birthdays/import/preview` — Validate CSV (1 MB / 500 rows max) and warn on duplicates.
- `POST /api/birthdays/import` — Import valid rows without overwriting existing records.
- `GET /api/birthdays/export/csv` — Formula-injection-safe CSV export.
- `GET /api/birthdays/export/ics` — Valid RFC 5545 yearly recurring ICS export.
- `GET /api/birthdays/:id` — Single birthday (`404` for other users).
- `PATCH /api/birthdays/:id` — Update birthday and cancel stale pending jobs.
- `DELETE /api/birthdays/:id` — Delete birthday and cancel pending jobs.
- `POST /api/birthdays/:id/memories` — Add celebration memory by year.
- `DELETE /api/birthdays/:id/memories/:memoryId` — Remove memory.

## Dashboard & Calendar
- `GET /api/dashboard/summary` — Totals, today, tomorrow, upcoming, recently celebrated.
- `GET /api/dashboard/upcoming?days=30` — Upcoming birthdays list.
- `GET /api/calendar/birthdays?year=2027&relationship=...` — Calendar events for year.

## Reminders & History (`/api/reminders`)
- `GET /api/reminders` — Filtered notification log history + channel statuses.
- `GET /api/reminders/jobs` — Recent scheduled reminder jobs.
- `PATCH /api/reminders/:id` — Cancel pending job.
- `POST /api/reminders/:id/retry` — Retry eligible `failed`/`deferred` job (`unknown_outcome` locked).

## Templates, Settings & Account
- `GET /api/templates`, `POST /api/templates`, `PATCH /api/templates/:id`, `DELETE /api/templates/:id`
- `GET /api/settings`, `PATCH /api/settings`, `GET /api/settings/export`
- `DELETE /api/account` — Password-confirmed full account & data deletion.

## Independent Email Channel (`/api/notifications/email`)
- `GET /api/notifications/email/status`
- `PATCH /api/notifications/email/preferences`
- `POST /api/notifications/email/verify-request`
- `POST /api/notifications/email/test` (`503` if not configured)

## Independent WhatsApp Channel (`/api/notifications/whatsapp`)
- `GET /api/notifications/whatsapp/status`
- `PATCH /api/notifications/whatsapp/settings` (E.164 validation, requires explicit consent)
- `POST /api/notifications/whatsapp/consent/revoke` (revokes consent, cancels pending WhatsApp jobs)
- `POST /api/notifications/whatsapp/test` (`503` if not configured)

## Webhooks & Internal Cron
- `GET /api/webhooks/whatsapp` — Meta `hub.verify_token` handshake.
- `POST /api/webhooks/whatsapp` — HMAC-SHA256 `X-Hub-Signature-256` verified delivery status & `STOP` opt-out handler.
- `POST /api/internal/run-reminders` — Protected by `x-cron-secret`; returns `202` immediately.
