import crypto from 'node:crypto';
import { DateTime } from 'luxon';
import { Birthday } from '../../models/Birthday.js';
import { User } from '../../models/User.js';
import { ReminderJob } from '../../models/ReminderJob.js';
import { NotificationLog } from '../../models/NotificationLog.js';
import { computeReminderSchedule, safeZone } from '../birthday/dateUtils.js';
import { getChannel } from '../notification/registry.js';
import { maskPhone, logger } from '../../utils/logger.js';

const HORIZON_HOURS = 48;
const LOCK_STALE_MS = 10 * 60 * 1000;

export function buildIdempotencyKey({ userId, birthdayId, occurrenceYear, daysBefore, channel, type = 'owner_reminder' }) {
  return `${userId}:${birthdayId}:${occurrenceYear}:${daysBefore}:${channel}:${type}`;
}

function maskEmail(email) {
  if (!email || !email.includes('@')) return '';
  const [local, domain] = email.split('@');
  return `${local.slice(0, 2)}***@${domain}`;
}

/**
 * Generates MongoDB ReminderJobs for occurrences due within the next 48 hours
 * (or earlier today for catch-up). Unique idempotencyKey prevents duplicates.
 */
export async function generateDueJobs({ now = new Date(), userIdFilter = null } = {}) {
  const birthdayQuery = { remindersEnabled: true };
  if (userIdFilter) birthdayQuery.userId = userIdFilter;

  const birthdays = await Birthday.find(birthdayQuery).lean();
  if (birthdays.length === 0) return { created: 0, expired: 0 };

  const userIds = [...new Set(birthdays.map((b) => String(b.userId)))];
  const users = await User.find({ _id: { $in: userIds } }).lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const horizonEnd = new Date(now.getTime() + HORIZON_HOURS * 60 * 60 * 1000);
  let created = 0;

  for (const birthday of birthdays) {
    const user = userMap.get(String(birthday.userId));
    if (!user) continue;

    const tz = safeZone(user.timezone);
    const localNow = DateTime.fromJSDate(now, { zone: tz });
    const localTodayStr = localNow.toISODate();
    const candidateYears = [localNow.year, localNow.year + 1];

    for (const rule of birthday.reminders || []) {
      if (!rule.enabled) continue;

      for (const occurrenceYear of candidateYears) {
        const { localDate, scheduledAtUtc, birthdayDateStr } = computeReminderSchedule({
          birthDay: birthday.birthDay,
          birthMonth: birthday.birthMonth,
          occurrenceYear,
          daysBefore: rule.daysBefore,
          time: rule.time || user.defaultReminderTime || '09:00',
          timezone: tz,
          leapDayPreference: user.leapDayPreference || 'feb28',
          quietHours: user.quietHours,
        });

        // Only generate jobs for today (catch-up) through the next 48 hours
        if (localDate < localTodayStr) continue;
        if (scheduledAtUtc > horizonEnd) continue;

        const idempotencyKey = buildIdempotencyKey({
          userId: user._id,
          birthdayId: birthday._id,
          occurrenceYear,
          daysBefore: rule.daysBefore,
          channel: rule.channel,
          type: 'owner_reminder',
        });

        try {
          const res = await ReminderJob.updateOne(
            { idempotencyKey },
            {
              $setOnInsert: {
                userId: user._id,
                birthdayId: birthday._id,
                occurrenceYear,
                daysBefore: rule.daysBefore,
                channel: rule.channel,
                type: 'owner_reminder',
                localDate,
                birthdayDateStr,
                scheduledAt: scheduledAtUtc,
                nextAttemptAt: scheduledAtUtc,
                status: 'pending',
                attemptCount: 0,
                maxAttempts: 3,
                idempotencyKey,
              },
            },
            { upsert: true }
          );
          if (res.upsertedCount > 0) created += 1;
        } catch (err) {
          if (err?.code !== 11000) {
            logger.error('Failed to upsert reminder job', { message: err?.message });
          }
        }
      }
    }
  }

  // Expire pending jobs from prior local days
  const expiredRes = await expireStaleJobs({ now });
  return { created, expired: expiredRes };
}

export async function expireStaleJobs({ now = new Date() } = {}) {
  const candidates = await ReminderJob.find({
    status: { $in: ['pending', 'deferred'] },
    scheduledAt: { $lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
  }).lean();

  if (candidates.length === 0) return 0;

  const userIds = [...new Set(candidates.map((c) => String(c.userId)))];
  const users = await User.find({ _id: { $in: userIds } }).select('timezone').lean();
  const tzMap = new Map(users.map((u) => [String(u._id), safeZone(u.timezone)]));

  let expiredCount = 0;
  for (const job of candidates) {
    const tz = tzMap.get(String(job.userId)) || 'Asia/Kolkata';
    const localTodayStr = DateTime.fromJSDate(now, { zone: tz }).toISODate();
    if (job.localDate < localTodayStr) {
      await ReminderJob.updateOne(
        { _id: job._id, status: { $in: ['pending', 'deferred'] } },
        {
          $set: {
            status: 'expired',
            lastError: 'Missed local reminder day; expired without sending.',
            completedAt: now,
          },
        }
      );
      expiredCount += 1;
    }
  }
  return expiredCount;
}

/**
 * Atomically claims a single due job so concurrent cron runs can never send it twice.
 */
export async function claimNextDueJob({ now = new Date(), workerId = crypto.randomUUID() } = {}) {
  const staleLockBefore = new Date(now.getTime() - LOCK_STALE_MS);

  return ReminderJob.findOneAndUpdate(
    {
      $or: [
        { status: { $in: ['pending', 'deferred'] }, nextAttemptAt: { $lte: now } },
        { status: 'processing', lockedAt: { $lt: staleLockBefore } },
      ],
    },
    {
      $set: {
        status: 'processing',
        lockedAt: now,
        lockOwner: workerId,
      },
      $inc: { attemptCount: 1 },
    },
    {
      sort: { nextAttemptAt: 1, scheduledAt: 1 },
      new: true,
    }
  );
}

/**
 * Processes all currently due reminder jobs safely through the channel registry.
 */
export async function processDueJobs({ now = new Date(), limit = 100 } = {}) {
  const workerId = crypto.randomUUID();
  const summary = { processed: 0, sent: 0, skipped: 0, failed: 0, deferred: 0, unknown: 0 };

  for (let i = 0; i < limit; i += 1) {
    const job = await claimNextDueJob({ now, workerId });
    if (!job) break;
    summary.processed += 1;

    const user = await User.findById(job.userId);
    const birthday = await Birthday.findOne({ _id: job.birthdayId, userId: job.userId });

    if (!user || !birthday || !birthday.remindersEnabled) {
      job.status = 'cancelled';
      job.lastError = 'Birthday or user account was removed or reminders were disabled.';
      job.completedAt = new Date();
      job.lockedAt = null;
      await job.save();
      summary.skipped += 1;
      continue;
    }

    // Double-check the local day hasn't already passed
    const tz = safeZone(user.timezone);
    const localTodayStr = DateTime.fromJSDate(now, { zone: tz }).toISODate();
    if (job.localDate < localTodayStr) {
      job.status = 'expired';
      job.lastError = 'Reminder date has passed in user timezone.';
      job.completedAt = new Date();
      job.lockedAt = null;
      await job.save();
      summary.skipped += 1;
      continue;
    }

    const channelMod = getChannel(job.channel);
    if (!channelMod) {
      job.status = 'failed';
      job.lastError = `Unknown notification channel: ${job.channel}`;
      job.completedAt = new Date();
      job.lockedAt = null;
      await job.save();
      summary.failed += 1;
      continue;
    }

    let result;
    try {
      result = await channelMod.send({
        user,
        birthday,
        daysBefore: job.daysBefore,
        birthdayDateStr: job.birthdayDateStr,
      });
    } catch (err) {
      logger.error('Channel send threw unexpectedly', { channel: job.channel, message: err?.message });
      result = {
        ok: false,
        simulated: false,
        outcome: 'unknown_outcome',
        retryable: false,
        safeError: 'Unexpected channel error. Marked unknown_outcome to prevent duplicates.',
      };
    }

    const recipientMasked =
      job.channel === 'whatsapp'
        ? maskPhone(user.whatsappSettings?.phoneE164)
        : maskEmail(user.email);

    let nextJobStatus = 'failed';
    if (result.ok) {
      nextJobStatus = 'sent';
      summary.sent += 1;
    } else if (result.outcome === 'skipped') {
      nextJobStatus = 'skipped';
      summary.skipped += 1;
    } else if (result.outcome === 'deferred') {
      nextJobStatus = 'deferred';
      summary.deferred += 1;
    } else if (result.outcome === 'unknown_outcome') {
      // NEVER auto-retry unknown delivery outcomes
      nextJobStatus = 'unknown_outcome';
      summary.unknown += 1;
    } else if (result.retryable && job.attemptCount < job.maxAttempts) {
      const backoffMs = result.retryAfterMs || Math.pow(3, job.attemptCount) * 5 * 60 * 1000;
      nextJobStatus = 'pending';
      job.nextAttemptAt = new Date(now.getTime() + backoffMs);
      summary.failed += 1;
    } else {
      nextJobStatus = 'failed';
      summary.failed += 1;
    }

    if (result.outcome === 'deferred') {
      job.nextAttemptAt = new Date(now.getTime() + (result.retryAfterMs || 6 * 60 * 60 * 1000));
    }

    job.status = nextJobStatus;
    job.providerMessageId = result.providerMessageId || job.providerMessageId || null;
    job.lastError = result.ok ? null : result.safeError || null;
    job.lockedAt = null;
    job.lockOwner = null;
    if (['sent', 'skipped', 'failed', 'unknown_outcome'].includes(nextJobStatus) && nextJobStatus !== 'pending') {
      job.completedAt = new Date();
    }
    await job.save();

    await NotificationLog.create({
      userId: user._id,
      birthdayId: birthday._id,
      birthdayName: birthday.name,
      jobId: job._id,
      channel: job.channel,
      type: 'owner_reminder',
      recipientMasked,
      scheduledAt: job.scheduledAt,
      attemptedAt: now,
      completedAt: new Date(),
      status: result.ok ? 'sent' : nextJobStatus === 'pending' ? 'failed' : nextJobStatus,
      simulated: Boolean(result.simulated),
      providerMessageId: result.providerMessageId || null,
      httpStatus: result.httpStatus || null,
      safeError: result.ok ? null : result.safeError || null,
      statusHistory: [
        {
          status: result.ok ? 'sent' : nextJobStatus,
          timestamp: new Date(),
          note: result.simulated
            ? 'SIMULATED (console mode)'
            : result.ok
              ? 'Accepted by provider'
              : result.safeError || '',
        },
      ],
    });

    // Record channel last status on user
    const channelPrefix = job.channel === 'whatsapp' ? 'whatsappSettings' : 'emailSettings';
    const userStatusUpdate = {
      [`${channelPrefix}.lastStatus`]: result.ok ? 'sent' : nextJobStatus,
      [`${channelPrefix}.lastError`]: result.ok ? null : result.safeError || null,
    };
    if (result.ok) {
      userStatusUpdate[`${channelPrefix}.lastSentAt`] = new Date();
    }
    await User.updateOne({ _id: user._id }, { $set: userStatusUpdate });
  }

  return summary;
}

export async function runReminderCycle({ now = new Date() } = {}) {
  const gen = await generateDueJobs({ now });
  const proc = await processDueJobs({ now });
  return { generated: gen, processed: proc };
}

/**
 * Removes unsent pending/deferred jobs when a birthday is edited or deleted so
 * updated schedules regenerate cleanly. Sent/failed/unknown_outcome records
 * are preserved to guarantee duplicate prevention.
 */
export async function cancelPendingJobsForBirthday(userId, birthdayId) {
  await ReminderJob.deleteMany({
    userId,
    birthdayId,
    status: { $in: ['pending', 'deferred'] },
  });
}
