import { getWhatsAppConfig } from './config.js';
import { timingSafeEqualStr, verifyHmacSha256Signature } from '../../../../utils/crypto.js';
import { ReminderJob } from '../../../../models/ReminderJob.js';
import { NotificationLog } from '../../../../models/NotificationLog.js';
import { User } from '../../../../models/User.js';
import { normalizeE164 } from '../../../../utils/phone.js';
import { logger } from '../../../../utils/logger.js';

const STOP_WORDS = new Set(['stop', 'unsubscribe', 'cancel', 'optout', 'opt out']);
const STATUS_PRIORITY = {
  queued: 0,
  sent: 1,
  delivered: 2,
  read: 3,
  failed: 4,
};

/**
 * GET /api/webhooks/whatsapp — Meta webhook verification handshake.
 */
export function verifyWebhook(req, res) {
  const cfg = getWhatsAppConfig();
  if (!cfg.verifyToken) {
    return res.status(503).json({
      error: 'WhatsApp webhook verify token is not configured.',
      code: 'WEBHOOK_NOT_CONFIGURED',
    });
  }

  const mode = String(req.query['hub.mode'] || '');
  const token = String(req.query['hub.verify_token'] || '');
  const challenge = String(req.query['hub.challenge'] || '');

  if (mode === 'subscribe' && timingSafeEqualStr(token, cfg.verifyToken)) {
    return res.status(200).send(challenge);
  }

  return res.status(403).json({ error: 'Webhook verification failed.', code: 'FORBIDDEN' });
}

/**
 * POST /api/webhooks/whatsapp — Delivery status updates & STOP opt-out handling.
 */
export async function handleWebhookEvent(req, res) {
  const cfg = getWhatsAppConfig();
  if (!cfg.appSecret) {
    return res.status(503).json({
      error: 'WhatsApp webhook app secret is not configured.',
      code: 'WEBHOOK_NOT_CONFIGURED',
    });
  }

  const sig = req.headers['x-hub-signature-256'];
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));

  if (!verifyHmacSha256Signature(rawBody, sig, cfg.appSecret)) {
    return res.status(401).json({
      error: 'Invalid webhook signature.',
      code: 'INVALID_SIGNATURE',
    });
  }

  const body = req.body;
  if (!body || body.object !== 'whatsapp_business_account') {
    return res.status(200).json({ received: true, ignored: true });
  }

  let statusUpdates = 0;
  let stopRevocations = 0;

  try {
    const entries = Array.isArray(body.entry) ? body.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change?.value || {};

        // 1. Delivery status callbacks
        const statuses = Array.isArray(value.statuses) ? value.statuses : [];
        for (const st of statuses) {
          const messageId = st?.id;
          const rawStatus = String(st?.status || '').toLowerCase();
          if (!messageId || !['sent', 'delivered', 'read', 'failed'].includes(rawStatus)) {
            continue;
          }

          const eventTime = st?.timestamp ? new Date(Number(st.timestamp) * 1000) : new Date();
          const safeNote =
            rawStatus === 'failed'
              ? `Meta delivery failed${st?.errors?.[0]?.code ? ` (code ${st.errors[0].code})` : ''}.`
              : `Meta status: ${rawStatus}`;

          const log = await NotificationLog.findOne({
            channel: 'whatsapp',
            providerMessageId: messageId,
          });
          if (log) {
            const currentRank = STATUS_PRIORITY[log.status] ?? 0;
            const incomingRank = STATUS_PRIORITY[rawStatus] ?? 0;
            log.statusHistory.push({ status: rawStatus, timestamp: eventTime, note: safeNote });
            if (incomingRank >= currentRank || rawStatus === 'failed') {
              log.status = rawStatus;
            }
            if (rawStatus === 'failed') {
              log.safeError = safeNote;
            }
            await log.save();
            statusUpdates += 1;
          }

          const job = await ReminderJob.findOne({
            channel: 'whatsapp',
            providerMessageId: messageId,
          });
          if (job) {
            const currentRank = STATUS_PRIORITY[job.status] ?? 0;
            const incomingRank = STATUS_PRIORITY[rawStatus] ?? 0;
            if (incomingRank >= currentRank || rawStatus === 'failed') {
              job.status = rawStatus;
            }
            if (rawStatus === 'failed') {
              job.lastError = safeNote;
            }
            await job.save();
          }
        }

        // 2. Incoming STOP / UNSUBSCRIBE opt-out replies
        const messages = Array.isArray(value.messages) ? value.messages : [];
        for (const msg of messages) {
          const textBody = String(msg?.text?.body || '').trim().toLowerCase();
          if (!STOP_WORDS.has(textBody)) continue;

          const fromNormalized = normalizeE164(`+${String(msg?.from || '').replace(/^\+/, '')}`);
          if (!fromNormalized) continue;

          const matchedUsers = await User.find({
            'whatsappSettings.phoneE164': fromNormalized,
            'whatsappSettings.consent.granted': true,
          });

          for (const matched of matchedUsers) {
            matched.whatsappSettings.enabled = false;
            matched.whatsappSettings.verificationStatus = 'revoked';
            matched.whatsappSettings.consent.granted = false;
            matched.whatsappSettings.consent.revokedAt = new Date();
            matched.whatsappSettings.consent.source = 'webhook_stop';
            matched.whatsappSettings.lastStatus = 'revoked';
            await matched.save();

            await ReminderJob.updateMany(
              {
                userId: matched._id,
                channel: 'whatsapp',
                status: { $in: ['pending', 'deferred'] },
              },
              {
                $set: {
                  status: 'cancelled',
                  lastError: 'Cancelled because owner revoked WhatsApp consent via STOP reply.',
                },
              }
            );
            stopRevocations += 1;
          }
        }
      }
    }
  } catch (err) {
    logger.error('Error processing WhatsApp webhook payload', { message: err?.message });
    return res.status(500).json({ error: 'Webhook processing error.' });
  }

  return res.status(200).json({ received: true, statusUpdates, stopRevocations });
}
