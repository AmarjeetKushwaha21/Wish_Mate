import express from 'express';
import { getEnv } from '../config/env.js';
import { timingSafeEqualStr } from '../utils/crypto.js';
import { triggerReminderCycle } from '../jobs/reminderScheduler.js';

const router = express.Router();

/**
 * External cron endpoint for production deployments (e.g. Render free tier).
 * Protected by x-cron-secret header. Returns 202 immediately and processes asynchronously.
 */
router.post('/run-reminders', (req, res) => {
  const { cronSecret } = getEnv();
  if (!cronSecret) {
    return res.status(503).json({
      error: 'CRON_SECRET is not configured on this server.',
      code: 'CRON_NOT_CONFIGURED',
    });
  }

  const provided = String(req.headers['x-cron-secret'] || '');
  if (!timingSafeEqualStr(provided, cronSecret)) {
    return res.status(401).json({ error: 'Invalid cron secret.', code: 'UNAUTHORIZED' });
  }

  setImmediate(() => {
    triggerReminderCycle('http-cron');
  });

  return res.status(202).json({ accepted: true, message: 'Reminder cycle triggered.' });
});

export default router;
