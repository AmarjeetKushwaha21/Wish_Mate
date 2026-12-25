import { getWhatsAppConfig } from './config.js';
import { toMetaRecipient } from '../../../../utils/phone.js';
import { logger } from '../../../../utils/logger.js';

const RATE_LIMIT_CODES = new Set([80007, 130429, 131048, 131056]);
const AUTH_ERROR_CODES = new Set([190, 10, 200]);
const TEMPLATE_ERROR_CODES = new Set([132000, 132001, 132005, 132007, 132012, 132015]);
const REQUEST_TIMEOUT_MS = 12000;

function parseRetryAfterMs(headerVal) {
  if (!headerVal) return 60_000;
  const secs = Number.parseInt(headerVal, 10);
  if (Number.isFinite(secs) && secs > 0) return Math.min(secs * 1000, 15 * 60 * 1000);
  const dateMs = Date.parse(headerVal);
  if (Number.isFinite(dateMs)) {
    return Math.min(Math.max(dateMs - Date.now(), 5_000), 15 * 60 * 1000);
  }
  return 60_000;
}

function classifyMetaError(status, errPayload, retryAfterHeader) {
  const code = errPayload?.error?.code;
  const subcode = errPayload?.error?.error_subcode;

  if (status === 429 || RATE_LIMIT_CODES.has(code)) {
    return {
      outcome: 'failed',
      retryable: true,
      retryAfterMs: parseRetryAfterMs(retryAfterHeader),
      safeError: 'WhatsApp Cloud API rate limit reached. Will retry after backoff.',
    };
  }

  if (status === 401 || status === 403 || AUTH_ERROR_CODES.has(code)) {
    return {
      outcome: 'failed',
      retryable: false,
      safeError: 'WhatsApp authentication failed. Check WHATSAPP_ACCESS_TOKEN and permissions.',
    };
  }

  if (TEMPLATE_ERROR_CODES.has(code)) {
    return {
      outcome: 'failed',
      retryable: false,
      safeError: 'WhatsApp reminder template is missing, unapproved, or has mismatched parameters.',
    };
  }

  if (code === 131030) {
    return {
      outcome: 'failed',
      retryable: false,
      safeError: 'Recipient phone number is not in Meta test allowed recipients list.',
    };
  }

  if (status >= 500) {
    return {
      outcome: 'unknown_outcome',
      retryable: false,
      safeError: 'WhatsApp Cloud API returned a server error. Outcome unknown; not retried automatically.',
    };
  }

  const label = code ? `Meta error ${code}${subcode ? `/${subcode}` : ''}` : `HTTP ${status}`;
  return {
    outcome: 'failed',
    retryable: false,
    safeError: `WhatsApp message rejected (${label}). Verify recipient number and template setup.`,
  };
}

/**
 * Sends an approved template message via the official Meta WhatsApp Business Platform Cloud API.
 * Uses global fetch lazily — never initializes connections at import time.
 */
export async function sendTemplateMessage({
  toE164,
  templateName,
  languageCode,
  bodyParameters,
  fetchImpl = globalThis.fetch,
}) {
  const cfg = getWhatsAppConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      notConfigured: true,
      simulated: false,
      outcome: 'skipped',
      retryable: false,
      safeError: 'WhatsApp Cloud API is not configured.',
    };
  }

  const metaTo = toMetaRecipient(toE164);
  if (!metaTo) {
    return {
      ok: false,
      simulated: false,
      outcome: 'failed',
      retryable: false,
      safeError: 'Invalid recipient phone number (must be E.164 format).',
    };
  }

  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      simulated: false,
      outcome: 'failed',
      retryable: false,
      safeError: 'HTTP fetch runtime is unavailable.',
    };
  }

  const url = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: metaTo,
    type: 'template',
    template: {
      name: templateName || cfg.reminderTemplate,
      language: { code: languageCode || cfg.templateLang },
      components: [
        {
          type: 'body',
          parameters: (bodyParameters || []).map((val) => ({
            type: 'text',
            text: String(val ?? '').slice(0, 120),
          })),
        },
      ],
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeout);
    const isAbort = err?.name === 'AbortError';
    logger.warn('WhatsApp Cloud API network error', {
      isAbort,
      to: toE164,
    });
    // Network drop or timeout after dispatch has an unknown delivery outcome — NEVER auto-retry
    return {
      ok: false,
      simulated: false,
      outcome: 'unknown_outcome',
      retryable: false,
      safeError: isAbort
        ? 'WhatsApp API request timed out. Delivery outcome unknown; not retried automatically.'
        : 'Network error reaching WhatsApp Cloud API. Outcome unknown; not retried automatically.',
    };
  } finally {
    clearTimeout(timeout);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const classified = classifyMetaError(
      response.status,
      data,
      response.headers?.get?.('retry-after')
    );
    return {
      ok: false,
      simulated: false,
      httpStatus: response.status,
      ...classified,
    };
  }

  const providerMessageId = data?.messages?.[0]?.id;
  if (!providerMessageId || typeof providerMessageId !== 'string') {
    return {
      ok: false,
      simulated: false,
      httpStatus: response.status,
      outcome: 'unknown_outcome',
      retryable: false,
      safeError: 'WhatsApp API returned 200 without a valid message ID. Outcome unknown; not retried automatically.',
    };
  }

  return {
    ok: true,
    simulated: false,
    httpStatus: response.status,
    outcome: 'sent',
    providerMessageId,
    retryable: false,
    safeError: null,
  };
}
