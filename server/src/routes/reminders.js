import express from 'express';
import { z } from 'zod';
import { NotificationLog } from '../models/NotificationLog.js';
import { ReminderJob } from '../models/ReminderJob.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { CHANNELS } from '../utils/constants.js';
import { getAllChannelStatuses, getChannel } from '../services/notification/registry.js';
import { processDueJobs } from '../services/reminder/schedulerService.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { channel, status, search, from, to, page = '1', limit = '25' } = req.query;
    const query = { userId: req.user._id };

    if (channel && CHANNELS.includes(channel)) query.channel = channel;
    if (status) query.status = String(status);
    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.birthdayName = { $regex: escaped, $options: 'i' };
    }
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(String(from));
      if (to) {
        const end = new Date(String(to));
        end.setUTCHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 25));

    const [items, total] = await Promise.all([
      NotificationLog.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      NotificationLog.countDocuments(query),
    ]);

    res.json({
      items,
      channels: getAllChannelStatuses(),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/jobs', async (req, res, next) => {
  try {
    const jobs = await ReminderJob.find({ userId: req.user._id })
      .sort({ scheduledAt: -1 })
      .limit(50)
      .lean();
    res.json({ items: jobs });
  } catch (err) {
    next(err);
  }
});

const patchJobSchema = z.object({
  status: z.enum(['cancelled']).optional(),
});

router.patch('/:id', validate(patchJobSchema), async (req, res, next) => {
  try {
    const job = await ReminderJob.findOne({ _id: req.params.id, userId: req.user._id });
    if (!job) {
      return res.status(404).json({ error: 'Reminder job not found.', code: 'NOT_FOUND' });
    }
    if (req.body.status === 'cancelled' && ['pending', 'deferred'].includes(job.status)) {
      job.status = 'cancelled';
      job.lastError = 'Cancelled by user.';
      await job.save();
    }
    res.json({ job });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/retry', async (req, res, next) => {
  try {
    // Allow retrying either by jobId or notificationLogId owned by this user
    let job = await ReminderJob.findOne({ _id: req.params.id, userId: req.user._id });
    if (!job) {
      const log = await NotificationLog.findOne({ _id: req.params.id, userId: req.user._id }).lean();
      if (log?.jobId) {
        job = await ReminderJob.findOne({ _id: log.jobId, userId: req.user._id });
      }
    }

    if (!job) {
      return res.status(404).json({ error: 'Reminder job not found.', code: 'NOT_FOUND' });
    }

    if (job.status === 'unknown_outcome') {
      return res.status(409).json({
        error: 'This reminder has an unknown delivery outcome and cannot be retried automatically to avoid duplicates.',
        code: 'UNKNOWN_OUTCOME_LOCKED',
      });
    }

    if (!['failed', 'deferred'].includes(job.status)) {
      return res.status(400).json({
        error: `Only failed or deferred jobs can be retried (current status: ${job.status}).`,
        code: 'NOT_RETRYABLE',
      });
    }

    const channelMod = getChannel(job.channel);
    if (!channelMod || !channelMod.isConfigured()) {
      return res.status(503).json({
        error: `The ${job.channel} channel is currently not configured or disabled.`,
        code: 'CHANNEL_NOT_CONFIGURED',
      });
    }

    job.status = 'pending';
    job.nextAttemptAt = new Date();
    job.maxAttempts = Math.max(job.maxAttempts, job.attemptCount + 1);
    job.lastError = null;
    await job.save();

    await processDueJobs({ now: new Date(), limit: 10 });
    const refreshed = await ReminderJob.findById(job._id).lean();
    res.json({ job: refreshed, message: 'Retry processed.' });
  } catch (err) {
    next(err);
  }
});

export default router;
