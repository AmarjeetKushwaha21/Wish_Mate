# WishMate WhatsApp Cloud API Setup Guide

WishMate uses **only Meta's official WhatsApp Business Platform Cloud API** (`https://developers.facebook.com/docs/whatsapp/cloud-api/`). It does **not** use `whatsapp-web.js`, Baileys, QR automation, or browser automation.

> **Important Scope:** Automated WhatsApp reminders in WishMate are sent **strictly to the logged-in account owner's opted-in WhatsApp number**—never to contacts saved in your birthday list. Birthday wishes to friends/family remain manual via `https://wa.me/...`.

---

## Test Mode vs Production Mode

| Aspect | Meta Test Environment (`WHATSAPP_ENV=test`) | Production (`WHATSAPP_ENV=production`) |
|---|---|---|
| **Sender number** | Free Meta test phone number | Your own verified business phone number |
| **Access token** | Temporary token (expires ~24h) | Permanent System User token |
| **Recipients** | Only phone numbers manually added to Meta's Allowed Recipients list (max 5) | Any opted-in E.164 phone number |
| **Billing** | Free sandbox | Meta Business payment method required per conversation/template category |
| **Business verification** | Not required | Required for higher limits and public launch |

---

## Step 1. Create a Meta Developer Account & App
1. Sign in at https://developers.facebook.com.
2. Click **My Apps → Create App**.
3. Choose **Other → Business** (or the WhatsApp use case depending on the dashboard layout).
4. Name your app (e.g., `WishMate Reminders`) and attach or create a Meta Business Portfolio.

## Step 2. Add the WhatsApp Business Platform Product
1. Inside your new app dashboard, click **Add Product → WhatsApp → Set up**.
2. Open **WhatsApp → API Setup**.
3. Copy:
   - **Phone number ID** → `WHATSAPP_PHONE_NUMBER_ID`
   - **WhatsApp Business Account ID** → `WHATSAPP_BUSINESS_ACCOUNT_ID`
   - **Temporary access token** (for testing only) → `WHATSAPP_ACCESS_TOKEN`

## Step 3. Add a Test Recipient Phone Number
1. Under **WhatsApp → API Setup → To**, click **Manage phone number list**.
2. Add your personal phone number in E.164 format (e.g., `+919876543210`).
3. Complete the OTP verification sent to your WhatsApp app.

## Step 4. Create & Submit the `wishmate_reminder` Message Template
1. Open **WhatsApp Manager → Account Tools → Message Templates → Create Template**.
2. **Category:** Utility
3. **Name:** `wishmate_reminder`
4. **Language:** English (`en`) — must match `WHATSAPP_TEMPLATE_LANG`
5. **Body text:**
   ```
   Hi {{1}}, this is a reminder that the birthday of {{2}} is on {{3}}. Open WishMate to prepare your wish.
   ```
6. Provide sample values when submitting:
   - `{{1}}`: `Amarjeet`
   - `{{2}}`: `Rahul (Best Friend)`
   - `{{3}}`: `20 January (Tomorrow)`
7. Submit and wait for Meta's status to show **Approved**.

## Step 5. Configure `server/.env` Manually
Never paste tokens or secrets into chat or commit `server/.env` to Git. Open `server/.env` locally and set:

```env
WHATSAPP_ENABLED=true
WHATSAPP_ENV=test
WHATSAPP_ACCESS_TOKEN=<your Meta token>
WHATSAPP_PHONE_NUMBER_ID=<your Phone Number ID>
WHATSAPP_BUSINESS_ACCOUNT_ID=<your WABA ID>
WHATSAPP_API_VERSION=v21.0
WHATSAPP_VERIFY_TOKEN=<generate random string>
WHATSAPP_APP_SECRET=<Meta App Settings -> Basic -> App Secret>
WHATSAPP_REMINDER_TEMPLATE=wishmate_reminder
WHATSAPP_TEMPLATE_LANG=en
```

Generate a random `WHATSAPP_VERIFY_TOKEN`:
```bash
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

## Step 6. Configure Render Environment Variables
In your Render backend service (**Environment → Add Environment Variable**), add the same variables above. Restart / redeploy the service.

## Step 7. Configure the Meta Webhook
1. In your Meta App Dashboard, go to **WhatsApp → Configuration → Webhook → Edit**.
2. **Callback URL:** `https://YOUR-RENDER-BACKEND.onrender.com/api/webhooks/whatsapp`
3. **Verify token:** Exact same value as `WHATSAPP_VERIFY_TOKEN`.
4. Click **Verify and Save** (WishMate handles `GET /api/webhooks/whatsapp` using timing-safe comparison).
5. Click **Manage** and subscribe to the **`messages`** webhook field.
   - WishMate verifies `X-Hub-Signature-256` against `WHATSAPP_APP_SECRET` on every `POST`.
   - Delivery statuses (`sent`, `delivered`, `read`, `failed`) automatically update `ReminderJob` and `NotificationLog`.
   - Incoming `STOP` / `UNSUBSCRIBE` replies automatically revoke the matching user's WhatsApp consent and cancel pending WhatsApp jobs.

## Step 8. Test a Real Personal Notification
1. Open WishMate → **Settings → WhatsApp Notifications**.
2. Confirm the status card shows **Connected** (and **Test Mode** or **Production**).
3. Enter your personal WhatsApp number (default country code `+91`).
4. Check the **Explicit Opt-In Consent** checkbox and toggle **Enable WhatsApp reminders**.
5. Click **Save WhatsApp Settings**.
6. Click **Send Test Notification**.
7. Check your WhatsApp app and WishMate's **Notification History** page for webhook status updates (`sent` → `delivered` → `read`).

> Do not assume WhatsApp is live until you receive an actual authorized test message on your device.

## Step 9. Production Deployment Checklist
1. Register and verify your dedicated WhatsApp Business phone number in Meta Business Suite.
2. Complete Meta Business Verification.
3. Add a valid payment method under Meta Billing.
4. Create a **System User** in Business Settings with `whatsapp_business_messaging` and `whatsapp_business_management` permissions and generate a **permanent access token**.
5. Confirm template `wishmate_reminder` is **Approved**.
6. Switch `WHATSAPP_ENV=production` and update `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` in Render.
7. Send one live test message and confirm webhook delivery updates appear.
