import { getEmailConfig } from './config.js';
import { sendConsoleAuthEmail, sendConsoleReminder } from './provider.console.js';
import { sendViaGmail, countGmailSentToday } from './provider.gmail.js';
import {
  buildVerificationEmail,
  buildPasswordResetEmail,
  buildTestEmail,
  buildReminderEmail,
} from './templates.js';

let lastChannelError = null;
let customTransport = null;

/**
 * Allows automated tests to inject a mock nodemailer transport.
 */
export function setEmailTransportForTest(transport) {
  customTransport = transport;
}

export function isConfigured() {
  const cfg = getEmailConfig();
  if (cfg.provider === 'gmail') return cfg.hasGmailCreds;
  return false; // Console mode is NOT real email delivery configured
}

export function getStatus() {
  const cfg = getEmailConfig();
  if (cfg.provider === 'gmail') {
    if (!cfg.hasGmailCreds) {
      return {
        channel: 'email',
        provider: 'gmail',
        configured: false,
        state: 'not_configured',
        dailyLimit: cfg.dailyLimit,
        message: 'EMAIL_PROVIDER is set to gmail, but GMAIL_USER or GMAIL_APP_PASSWORD is missing.',
        lastError: lastChannelError,
      };
    }
    return {
      channel: 'email',
      provider: 'gmail',
      configured: true,
      state: 'ready',
      dailyLimit: cfg.dailyLimit,
      message: 'Gmail SMTP is configured. Note: Gmail confirms acceptance ("sent"), not final inbox delivery.',
      lastError: lastChannelError,
    };
  }

  return {
    channel: 'email',
    provider: 'console',
    configured: false,
    state: 'simulated',
    dailyLimit: cfg.dailyLimit,
    message: 'Running in SIMULATED console mode. Verification/reset links print to the server console; reminder emails are skipped.',
    lastError: lastChannelError,
  };
}

export async function getStatusWithQuota() {
  const base = getStatus();
  if (base.provider === 'gmail' && base.configured) {
    try {
      const sentToday = await countGmailSentToday();
      return { ...base, sentToday };
    } catch {
      return { ...base, sentToday: 0 };
    }
  }
  return { ...base, sentToday: 0 };
}

export async function send(payload) {
  const { user, birthday, daysBefore, birthdayDateStr } = payload;
  const cfg = getEmailConfig();

  if (!user?.emailVerified) {
    return {
      ok: false,
      simulated: false,
      outcome: 'skipped',
      retryable: false,
      safeError: 'Owner email address is not verified.',
    };
  }

  if (user?.emailSettings?.enabled === false) {
    return {
      ok: false,
      simulated: false,
      outcome: 'skipped',
      retryable: false,
      safeError: 'Email reminders are disabled by the user.',
    };
  }

  if (cfg.provider !== 'gmail') {
    return sendConsoleReminder({ birthdayName: birthday?.name, daysBefore });
  }

  if (!cfg.hasGmailCreds) {
    return {
      ok: false,
      simulated: false,
      outcome: 'skipped',
      retryable: false,
      safeError: 'Gmail SMTP is not configured.',
    };
  }

  const emailContent = buildReminderEmail({
    ownerName: user.fullName,
    birthdayName: birthday.name,
    relationship: birthday.relationship,
    birthdayDateStr,
    daysBefore,
    birthdayUrl: `${cfg.clientUrl}/birthdays/${birthday._id}`,
    settingsUrl: `${cfg.clientUrl}/settings/email`,
  });

  const result = await sendViaGmail({
    to: user.email,
    ...emailContent,
    checkDailyCap: true,
    transportOverride: customTransport,
  });

  lastChannelError = result.ok ? null : result.safeError;
  return result;
}

export async function sendAuthEmail({ type, to, name, link }) {
  const cfg = getEmailConfig();
  const content =
    type === 'verify_email'
      ? buildVerificationEmail({ name, verifyUrl: link })
      : buildPasswordResetEmail({ name, resetUrl: link });

  if (cfg.provider !== 'gmail') {
    return sendConsoleAuthEmail({ to, subject: content.subject, text: content.text, link });
  }

  if (!cfg.hasGmailCreds) {
    return {
      ok: false,
      notConfigured: true,
      simulated: false,
      outcome: 'failed',
      retryable: false,
      safeError: 'Gmail SMTP is not configured. Missing GMAIL_USER or GMAIL_APP_PASSWORD.',
    };
  }

  const result = await sendViaGmail({
    to,
    ...content,
    checkDailyCap: true,
    transportOverride: customTransport,
  });
  lastChannelError = result.ok ? null : result.safeError;
  return result;
}

export async function sendTestEmail({ user }) {
  const cfg = getEmailConfig();
  if (cfg.provider !== 'gmail' || !cfg.hasGmailCreds) {
    return {
      ok: false,
      notConfigured: true,
      simulated: cfg.provider === 'console',
      outcome: 'skipped',
      safeError:
        cfg.provider === 'console'
          ? 'Email channel is in console (SIMULATED) mode. Configure GMAIL_USER and GMAIL_APP_PASSWORD to send real emails.'
          : 'Gmail SMTP is not configured. Missing GMAIL_USER or GMAIL_APP_PASSWORD.',
    };
  }

  const content = buildTestEmail({ name: user.fullName });
  const result = await sendViaGmail({
    to: user.email,
    ...content,
    checkDailyCap: true,
    transportOverride: customTransport,
  });
  lastChannelError = result.ok ? null : result.safeError;
  return result;
}
