import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../../../../middleware/auth.js';
import { validate } from '../../../../middleware/validate.js';
import { testNotificationLimiter, webhookLimiter } from '../../../../middleware/rateLimits.js';
import { User } from '../../../../models/User.js';
import { ReminderJob } from '../../../../models/ReminderJob.js';
import { NotificationLog } from '../../../../models/NotificationLog.js';
import { normalizeE164 } from '../../../../utils/phone.js';
import { maskPhone } from '../../../../utils/logger.js';
import { getStatus, sendTestMessage } from './service.js';
import { verifyWebhook, handleWebhookEvent } from './webhook.js';

const router = express.Router();

router.get('/status', requireAuth, async (req, res, next) => {
  try {
    const status = getStatus();
    const recentLogs = await NotificationLog.find({
      userId: req.user._id,
      channel: 'whatsapp',
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const safeUser = req.user.toSafeJSON();
    res.json({
      channel: status,
      settings: safeUser.whatsappSettings,
      recentLogs,
    });
  } catch (err) {
    next(err);
  }
});

const settingsSchema = z.object({
  enabled: z.boolean().optional(),
  countryCode: z.string().regex(/^\+[1-9]\d{0,3}$/, 'Country code must look like +91.').default('+91'),
  phone: z.string().max(25).optional().nullable(),
  consentGranted: z.boolean().optional(),
  includeRelationship: z.boolean().optional(),
  defaultTime: z.string().regex(/^\d{2}:\d{2}$/, 'Default time must be HH:mm.').optional(),
});

router.patch('/settings', requireAuth, validate(settingsSchema), async (req, res, next) => {
  try {
    const { enabled, countryCode, phone, consentGranted, includeRelationship, defaultTime } = req.body;
    const current = req.user.whatsappSettings || {};

    let nextPhoneE164 = current.phoneE164 || null;
    if (phone !== undefined) {
      if (phone === null || phone.trim() === '') {
        nextPhoneE164 = null;
      } else {
        const normalized = normalizeE164(phone, countryCode);
        if (!normalized) {
          return res.status(400).json({
            error: 'Enter a valid phone number in E.164 format (for example +919876543210 or 10 digits with country code).',
            code: 'INVALID_PHONE',
          });
        }
        nextPhoneE164 = normalized;
      }
    }

    const phoneChanged = nextPhoneE164 !== (current.phoneE164 || null);
    const wantsEnable = enabled !== undefined ? enabled : Boolean(current.enabled);
    const nextConsent =
      consentGranted !== undefined ? consentGranted : Boolean(current.consent?.granted);

    // Never allow enabling WhatsApp reminders without explicit opt-in consent and a valid number
    if (wantsEnable && !nextConsent) {
      return res.status(400).json({
        error: 'Explicit user opt-in consent is required before enabling WhatsApp reminders.',
        code: 'CONSENT_REQUIRED',
      });
    }
    if (wantsEnable && !nextPhoneE164) {
      return res.status(400).json({
        error: 'Please enter your personal WhatsApp phone number before enabling reminders.',
        code: 'PHONE_REQUIRED',
      });
    }

    const updateSet = {
      'whatsappSettings.enabled': wantsEnable,
      'whatsappSettings.countryCode': countryCode,
      'whatsappSettings.phoneE164': nextPhoneE164,
    };

    if (includeRelationship !== undefined) {
      updateSet['whatsappSettings.preferences.includeRelationship'] = includeRelationship;
    }
    if (defaultTime !== undefined) {
      updateSet['whatsappSettings.preferences.defaultTime'] = defaultTime;
    }

    if (phoneChanged) {
      updateSet['whatsappSettings.verificationStatus'] = 'unverified';
      updateSet['whatsappSettings.verifiedAt'] = null;
    }

    if (consentGranted === true && !current.consent?.granted) {
      updateSet['whatsappSettings.consent.granted'] = true;
      updateSet['whatsappSettings.consent.grantedAt'] = new Date();
      updateSet['whatsappSettings.consent.revokedAt'] = null;
      updateSet['whatsappSettings.consent.source'] = 'settings_ui';
    } else if (consentGranted === false) {
      updateSet['whatsappSettings.consent.granted'] = false;
      updateSet['whatsappSettings.consent.revokedAt'] = new Date();
      updateSet['whatsappSettings.consent.source'] = 'settings_ui';
      updateSet['whatsappSettings.enabled'] = false;
      updateSet['whatsappSettings.verificationStatus'] = 'revoked';
    }

    const updated = await User.findOneAndUpdate(
      { _id: req.user._id },
      { $set: updateSet },
      { new: true }
    );

    if (!wantsEnable || consentGranted === false) {
      await ReminderJob.updateMany(
        {
          userId: req.user._id,
          channel: 'whatsapp',
          status: { $in: ['pending', 'deferred'] },
        },
        {
          $set: {
            status: 'cancelled',
            lastError: 'Cancelled because personal WhatsApp reminders were disabled or consent was revoked.',
          },
        }
      );
    }

    res.json({
      user: updated.toSafeJSON(),
      message: 'WhatsApp notification settings saved.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/consent/revoke', requireAuth, async (req, res, next) => {
  try {
    const updated = await User.findOneAndUpdate(
      { _id: req.user._id },
      {
        $set: {
          'whatsappSettings.enabled': false,
          'whatsappSettings.consent.granted': false,
          'whatsappSettings.consent.revokedAt': new Date(),
          'whatsappSettings.consent.source': 'settings_ui',
          'whatsappSettings.verificationStatus': 'revoked',
          'whatsappSettings.lastStatus': 'revoked',
        },
      },
      { new: true }
    );

    await ReminderJob.updateMany(
      {
        userId: req.user._id,
        channel: 'whatsapp',
        status: { $in: ['pending', 'deferred'] },
      },
      {
        $set: {
          status: 'cancelled',
          lastError: 'Cancelled because owner revoked WhatsApp consent.',
        },
      }
    );

    res.json({
      user: updated.toSafeJSON(),
      message: 'WhatsApp consent revoked and pending WhatsApp reminders cancelled.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/test', requireAuth, testNotificationLimiter, async (req, res, next) => {
  try {
    const result = await sendTestMessage({ user: req.user });

    if (result.notConfigured) {
      return res.status(503).json({
        error: result.safeError,
        code: 'CHANNEL_NOT_CONFIGURED',
      });
    }

    const logStatus = result.ok ? 'sent' : result.outcome === 'unknown_outcome' ? 'unknown_outcome' : 'failed';

    await NotificationLog.create({
      userId: req.user._id,
      channel: 'whatsapp',
      type: 'test',
      recipientMasked: maskPhone(req.user.whatsappSettings?.phoneE164),
      status: logStatus,
      simulated: false,
      providerMessageId: result.providerMessageId || null,
      httpStatus: result.httpStatus || null,
      safeError: result.safeError || null,
      completedAt: new Date(),
      statusHistory: [
        {
          status: logStatus,
          timestamp: new Date(),
          note: result.ok ? 'Accepted by Meta WhatsApp Cloud API.' : result.safeError || 'Send failed.',
        },
      ],
    });

    const userUpdate = {
      'whatsappSettings.lastTestSentAt': new Date(),
      'whatsappSettings.lastStatus': logStatus,
      'whatsappSettings.lastError': result.ok ? null : result.safeError,
    };
    if (result.ok) {
      userUpdate['whatsappSettings.verificationStatus'] = 'test_sent';
      userUpdate['whatsappSettings.verifiedAt'] = new Date();
    }

    await User.findOneAndUpdate({ _id: req.user._id }, { $set: userUpdate });

    if (!result.ok) {
      return res.status(result.httpStatus === 429 ? 429 : 400).json({
        error: result.safeError || 'Unable to send WhatsApp test notification.',
        code: result.outcome === 'unknown_outcome' ? 'UNKNOWN_OUTCOME' : 'WHATSAPP_SEND_FAILED',
      });
    }

    res.json({
      ok: true,
      status: 'sent',
      providerMessageId: result.providerMessageId,
      message: 'Test reminder accepted by Meta WhatsApp Cloud API. Delivery updates will appear via webhook once delivered.',
    });
  } catch (err) {
    next(err);
  }
});

export const webhookRouter = express.Router();
webhookRouter.get('/', webhookLimiter, verifyWebhook);
webhookRouter.post('/', webhookLimiter, handleWebhookEvent);

export default router;
