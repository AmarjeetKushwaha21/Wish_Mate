# WishMate project rules

- Stack: JavaScript only. React + Vite + Tailwind CSS in client/, Node + Express + Mongoose in server/. Use npm.
- No AI text generation and no AI APIs inside the app.
- No Redis, BullMQ, Docker or TypeScript.
- Email and WhatsApp stay separate modules (`server/src/services/notification/channels/email/` and `channels/whatsapp/`). Missing API keys must never crash or block the app.
- Automated WhatsApp reminders go ONLY to the logged-in account owner's opted-in WhatsApp number (never to birthday contacts).
- Never print, hardcode or commit secrets. Keep `.env.example` current; never overwrite `.env` files.
- Every private database query must filter by the logged-in `userId`.
- Console and mock providers must label messages "SIMULATED". Never report them as sent or delivered.
- Never send real WhatsApp or email messages from tests.
- Never fake data, API responses or test results. Do not delete or weaken a test to make it pass.
- After each phase run the tests and the client build, fix errors, and test the pages in the browser at 375px and 1280px width.
