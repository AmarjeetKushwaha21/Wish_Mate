import { getWhatsAppConfig } from './config.js';
import { sendTemplateMessage } from './client.js';
import { isValidE164 } from '../../../../utils/phone.js';

let lastChannelError = null;
let customSender = null;

/**
 * Allows automated tests to inject a mocked Cloud API sender.
 * Tests must NEVER hit real Meta Graph API endpoints.
 */
export function setWhatsAppSenderForTest(senderFn) {
  customSender = senderFn;
}

export function isConfigured() {
  return getWhatsAppConfig().configured;
}

export function getStatus() {
  const cfg = getWhatsAppConfig();
  if (!cfg.configured) {
    return {
      channel: 'whatsapp',
      configured: false,
      enabled: cfg.enabled,
      state: 'not_configured',
      environment: cfg.environment,
      templateName: cfg.reminderTemplate,
      templateLang: cfg.templateLang,
      webhookConfigured: cfg.webhookConfigured,
      missingVariables: cfg.missing,
      message: 'WhatsApp Cloud API is not configured. Add required Meta environment variables to enable personal WhatsApp reminders.',
      lastError: lastChannelError,
    };
  }

  return {
    channel: 'whatsapp',
    configured: true,
    enabled: cfg.enabled,
    state: 'ready',
    environment: cfg.environment,
    templateName: cfg.reminderTemplate,
    templateLang: cfg.templateLang,
    webhookConfigured: cfg.webhookConfigured,
    missingVariables: [],
    message:
      cfg.environment === 'production'
        ? 'Connected to Meta WhatsApp Cloud API (Production mode).'
        : 'Connected to Meta WhatsApp Cloud API (Test mode — only allowed test recipients can receive messages).',
    lastError: lastChannelError,
  };
}

function formatOwnerFirstName(fullName) {
  const first = String(fullName || 'there').trim().split(/\s+/)[0];
  return first || 'there';
}

function formatReminderTarget({ birthdayName, relationship, includeRelationship }) {
  if (includeRelationship && relationship) {
    return `${birthdayName} (${relationship})`;
  }
  return birthdayName;
}

function formatDateTiming({ birthdayDateStr, daysBefore }) {
  if (daysBefore === 0) return `${birthdayDateStr} (Today!)`;
  if (daysBefore === 1) return `${birthdayDateStr} (Tomorrow)`;
  return `${birthdayDateStr} (in ${daysBefore} days)`;
}

/**
 * Sends a PERSONAL birthday reminder ONLY to the logged-in account owner's WhatsApp number.
 * NEVER sends to birthday contacts.
 */
export async function send({ user, birthday, daysBefore, birthdayDateStr }) {
  const cfg = getWhatsAppConfig();
  if (!cfg.configured && !customSender) {
    return {
      ok: false,
      notConfigured: true,
      simulated: false,
      outcome: 'skipped',
      retryable: false,
      safeError: 'WhatsApp Cloud API is not configured.',
    };
  }

  const wa = user?.whatsappSettings;
  if (!wa?.enabled) {
    return {
      ok: false,
      simulated: false,
      outcome: 'skipped',
      retryable: false,
      safeError: 'Personal WhatsApp reminders are disabled by the user.',
    };
  }

  if (!wa?.consent?.granted) {
    return {
      ok: false,
      simulated: false,
      outcome: 'skipped',
      retryable: false,
      safeError: 'Explicit WhatsApp opt-in consent is required before sending reminders.',
    };
  }

  // Strictly use the account owner's phone number — NEVER birthday.phoneE164
  const ownerPhone = wa.phoneE164;
  if (!isValidE164(ownerPhone)) {
    return {
      ok: false,
      simulated: false,
      outcome: 'failed',
      retryable: false,
      safeError: 'Account owner WhatsApp phone number is missing or invalid.',
    };
  }

  const bodyParameters = [
    formatOwnerFirstName(user.fullName),
    formatReminderTarget({
      birthdayName: birthday.name,
      relationship: birthday.relationship,
      includeRelationship: wa.preferences?.includeRelationship !== false,
    }),
    formatDateTiming({ birthdayDateStr, daysBefore }),
  ];

  const sender = customSender || sendTemplateMessage;
  const result = await sender({
    toE164: ownerPhone,
    templateName: cfg.reminderTemplate,
    languageCode: cfg.templateLang,
    bodyParameters,
    meta: { recipientRole: 'account_owner', birthdayId: String(birthday._id || '') },
  });

  lastChannelError = result.ok ? null : result.safeError;
  return result;
}

export async function sendTestMessage({ user }) {
  const cfg = getWhatsAppConfig();
  if (!cfg.configured && !customSender) {
    return {
      ok: false,
      notConfigured: true,
      simulated: false,
      outcome: 'skipped',
      safeError: 'WhatsApp Cloud API is not configured. Missing required Meta environment variables.',
    };
  }

  const wa = user?.whatsappSettings;
  if (!wa?.consent?.granted) {
    return {
      ok: false,
      simulated: false,
      outcome: 'failed',
      safeError: 'Please grant explicit opt-in consent before sending a test notification.',
    };
  }

  if (!isValidE164(wa?.phoneE164)) {
    return {
      ok: false,
      simulated: false,
      outcome: 'failed',
      safeError: 'Please save a valid E.164 WhatsApp phone number first.',
    };
  }

  const bodyParameters = [
    formatOwnerFirstName(user.fullName),
    'Test Birthday Reminder (WishMate)',
    'Today (Connection Check)',
  ];

  const sender = customSender || sendTemplateMessage;
  const result = await sender({
    toE164: wa.phoneE164,
    templateName: cfg.reminderTemplate,
    languageCode: cfg.templateLang,
    bodyParameters,
    meta: { recipientRole: 'account_owner', isTest: true },
  });

  lastChannelError = result.ok ? null : result.safeError;
  return result;
}
