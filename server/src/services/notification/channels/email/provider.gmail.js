import nodemailer from 'nodemailer';
import { getEmailConfig } from './config.js';
import { NotificationLog } from '../../../../models/NotificationLog.js';

function getStartOfUtcDay() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Creates transporter lazily on send — never at import time.
 */
function createTransporter(cfg) {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: cfg.gmailUser,
      pass: cfg.gmailAppPassword,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export async function countGmailSentToday() {
  const start = getStartOfUtcDay();
  return NotificationLog.countDocuments({
    channel: 'email',
    simulated: false,
    status: 'sent',
    completedAt: { $gte: start },
  });
}

export async function sendViaGmail({ to, subject, html, text, checkDailyCap = true, transportOverride = null }) {
  const cfg = getEmailConfig();
  if (!cfg.hasGmailCreds) {
    return {
      ok: false,
      simulated: false,
      outcome: 'failed',
      retryable: false,
      safeError: 'Gmail credentials (GMAIL_USER / GMAIL_APP_PASSWORD) are not configured.',
    };
  }

  if (checkDailyCap) {
    const sentToday = await countGmailSentToday();
    if (sentToday >= cfg.dailyLimit) {
      return {
        ok: false,
        simulated: false,
        outcome: 'deferred',
        retryable: true,
        retryAfterMs: 6 * 60 * 60 * 1000,
        safeError: `Gmail daily cap (${cfg.dailyLimit}) reached. Deferred until the next window.`,
      };
    }
  }

  const transporter = transportOverride || createTransporter(cfg);

  try {
    const info = await transporter.sendMail({
      from: `"WishMate" <${cfg.gmailUser}>`,
      to,
      subject,
      text,
      html,
    });

    return {
      ok: true,
      simulated: false,
      outcome: 'sent',
      providerMessageId: info?.messageId || null,
      safeError: null,
    };
  } catch (err) {
    const code = err?.code || '';
    const responseCode = err?.responseCode || 0;
    const isAuthError = responseCode === 534 || responseCode === 535 || code === 'EAUTH';
    const isTimeout = code === 'ETIMEDOUT' || code === 'ESOCKET';
    const isTemp = responseCode >= 400 && responseCode < 500;

    if (isTimeout) {
      // Unknown delivery outcome after socket timeout — avoid duplicate sends
      return {
        ok: false,
        simulated: false,
        outcome: 'unknown_outcome',
        retryable: false,
        safeError: 'Gmail connection timed out. Outcome unknown; not retried automatically.',
      };
    }

    return {
      ok: false,
      simulated: false,
      outcome: 'failed',
      retryable: !isAuthError && isTemp,
      safeError: isAuthError
        ? 'Gmail authentication failed. Verify GMAIL_USER and your 16-character App Password.'
        : 'Gmail rejected the email request. Check SMTP configuration and recipient address.',
    };
  }
}
