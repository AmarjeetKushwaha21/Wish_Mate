import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../../../../middleware/auth.js';
import { validate } from '../../../../middleware/validate.js';
import { testNotificationLimiter } from '../../../../middleware/rateLimits.js';
import { User } from '../../../../models/User.js';
import { AuthToken } from '../../../../models/AuthToken.js';
import { NotificationLog } from '../../../../models/NotificationLog.js';
import { generateRandomToken, sha256Hex } from '../../../../utils/crypto.js';
import { getEnv } from '../../../../config/env.js';
import { getStatusWithQuota, sendAuthEmail, sendTestEmail } from './service.js';

const router = express.Router();

function maskEmail(email) {
  if (!email || !email.includes('@')) return '';
  const [local, domain] = email.split('@');
  const shown = local.slice(0, 2);
  return `${shown}***@${domain}`;
}

router.get('/status', requireAuth, async (req, res, next) => {
  try {
    const status = await getStatusWithQuota();
    const recentLogs = await NotificationLog.find({
      userId: req.user._id,
      channel: 'email',
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    res.json({
      channel: status,
      settings: req.user.emailSettings,
      email: req.user.email,
      emailVerified: req.user.emailVerified,
      recentLogs,
    });
  } catch (err) {
    next(err);
  }
});

const prefsSchema = z.object({
  enabled: z.boolean(),
});

router.patch('/preferences', requireAuth, validate(prefsSchema), async (req, res, next) => {
  try {
    const updated = await User.findOneAndUpdate(
      { _id: req.user._id },
      { $set: { 'emailSettings.enabled': req.body.enabled } },
      { new: true }
    );
    res.json({ user: updated.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-request', requireAuth, testNotificationLimiter, async (req, res, next) => {
  try {
    if (req.user.emailVerified) {
      return res.json({ message: 'Your email address is already verified.' });
    }

    const rawToken = generateRandomToken(32);
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await AuthToken.deleteMany({ userId: req.user._id, type: 'verify_email', usedAt: null });
    await AuthToken.create({
      userId: req.user._id,
      tokenHash,
      type: 'verify_email',
      expiresAt,
    });

    const { clientUrl } = getEnv();
    const verifyUrl = `${clientUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
    const result = await sendAuthEmail({
      type: 'verify_email',
      to: req.user.email,
      name: req.user.fullName,
      link: verifyUrl,
    });

    await NotificationLog.create({
      userId: req.user._id,
      channel: 'email',
      type: 'auth',
      recipientMasked: maskEmail(req.user.email),
      status: result.simulated ? 'skipped' : result.ok ? 'sent' : result.outcome === 'unknown_outcome' ? 'unknown_outcome' : 'failed',
      simulated: Boolean(result.simulated),
      providerMessageId: result.providerMessageId || null,
      safeError: result.safeError || null,
      completedAt: new Date(),
    });

    if (result.notConfigured) {
      return res.status(503).json({
        ok: false,
        error: result.safeError,
        code: 'CHANNEL_NOT_CONFIGURED',
      });
    }

    if (!result.simulated && !result.ok) {
      return res.status(result.outcome === 'deferred' ? 429 : 502).json({
        ok: false,
        error: result.safeError || 'Unable to send verification email.',
        code: result.outcome === 'unknown_outcome' ? 'UNKNOWN_OUTCOME' : 'EMAIL_SEND_FAILED',
      });
    }

    res.json({
      ok: true,
      simulated: Boolean(result.simulated),
      message: result.simulated
        ? 'SIMULATED: Verification link logged to the server console (development mode).'
        : 'Verification email accepted by Gmail. Please check your inbox.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/test', requireAuth, testNotificationLimiter, async (req, res, next) => {
  try {
    if (!req.user.emailVerified) {
      return res.status(400).json({
        error: 'Please verify your email address before sending a test email.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    const result = await sendTestEmail({ user: req.user });

    if (result.notConfigured) {
      return res.status(503).json({
        error: result.safeError,
        code: 'CHANNEL_NOT_CONFIGURED',
        simulated: Boolean(result.simulated),
      });
    }

    const logStatus = result.ok
      ? 'sent'
      : result.outcome === 'deferred'
        ? 'deferred'
        : result.outcome === 'unknown_outcome'
          ? 'unknown_outcome'
          : 'failed';

    await NotificationLog.create({
      userId: req.user._id,
      channel: 'email',
      type: 'test',
      recipientMasked: maskEmail(req.user.email),
      status: logStatus,
      simulated: false,
      providerMessageId: result.providerMessageId || null,
      safeError: result.safeError || null,
      completedAt: new Date(),
    });

    await User.findOneAndUpdate(
      { _id: req.user._id },
      {
        $set: {
          'emailSettings.lastTestSentAt': new Date(),
          'emailSettings.lastStatus': logStatus,
          'emailSettings.lastError': result.ok ? null : result.safeError,
        },
      }
    );

    if (!result.ok) {
      const httpCode = result.outcome === 'deferred' ? 429 : result.outcome === 'unknown_outcome' ? 504 : 502;
      return res.status(httpCode).json({
        error: result.safeError || 'Failed to send test email.',
        code:
          result.outcome === 'deferred'
            ? 'DAILY_CAP_REACHED'
            : result.outcome === 'unknown_outcome'
              ? 'UNKNOWN_OUTCOME'
              : 'EMAIL_SEND_FAILED',
      });
    }

    res.json({
      ok: true,
      status: 'sent',
      message: 'Test email accepted by Gmail SMTP. (Gmail does not report final inbox delivery.)',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
