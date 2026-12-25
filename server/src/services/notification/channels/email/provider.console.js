import { logger } from '../../../../utils/logger.js';

/**
 * Development-only console email provider.
 * NEVER reports messages as sent or delivered; always labels output SIMULATED.
 */
export async function sendConsoleAuthEmail({ to, subject, text, link }) {
  logger.info(`[SIMULATED EMAIL] ${subject}`, {
    mode: 'SIMULATED',
    recipient: to ? `${to.slice(0, 2)}***` : '',
    preview: link || text?.slice(0, 120),
  });
  return {
    ok: true,
    simulated: true,
    outcome: 'skipped',
    providerMessageId: null,
    safeError: null,
  };
}

export async function sendConsoleReminder({ birthdayName, daysBefore }) {
  logger.info('[SIMULATED EMAIL] Reminder skipped in console mode', {
    mode: 'SIMULATED',
    birthdayName,
    daysBefore,
  });
  return {
    ok: false,
    simulated: true,
    outcome: 'skipped',
    providerMessageId: null,
    retryable: false,
    safeError: 'Email provider is in console mode (SIMULATED). Configure Gmail SMTP to send real reminders.',
  };
}
