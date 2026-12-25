import express from 'express';
import { DateTime } from 'luxon';
import { Birthday } from '../models/Birthday.js';
import { ReminderJob } from '../models/ReminderJob.js';
import { requireAuth } from '../middleware/auth.js';
import { getNextBirthdayInfo, safeZone } from '../services/birthday/dateUtils.js';

const router = express.Router();
router.use(requireAuth);

router.get('/summary', async (req, res, next) => {
  try {
    const tz = safeZone(req.user.timezone);
    const localToday = DateTime.fromJSDate(new Date(), { zone: tz });
    const docs = await Birthday.find({ userId: req.user._id }).lean();

    const enriched = docs.map((d) => ({
      ...d,
      ...getNextBirthdayInfo(d, {
        timezone: tz,
        leapDayPreference: req.user.leapDayPreference,
      }),
    }));

    const today = enriched.filter((b) => b.daysUntil === 0);
    const tomorrow = enriched.filter((b) => b.daysUntil === 1);
    const thisWeek = enriched.filter((b) => b.daysUntil >= 0 && b.daysUntil <= 7);
    const thisMonth = enriched.filter((b) => b.birthMonth === localToday.month);
    const upcoming = enriched
      .filter((b) => b.daysUntil > 1 && b.daysUntil <= 60)
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, 12);
    const recentlyCelebrated = enriched
      .filter((b) => b.daysSinceLast > 0 && b.daysSinceLast <= 30)
      .sort((a, b) => a.daysSinceLast - b.daysSinceLast)
      .slice(0, 6);

    const pendingJobs = await ReminderJob.countDocuments({
      userId: req.user._id,
      status: { $in: ['pending', 'deferred'] },
    });

    res.json({
      stats: {
        total: enriched.length,
        today: today.length,
        thisWeek: thisWeek.length,
        thisMonth: thisMonth.length,
        pendingReminders: pendingJobs,
      },
      today,
      tomorrow,
      upcoming,
      recentlyCelebrated,
      timezone: tz,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/upcoming', async (req, res, next) => {
  try {
    const days = Math.min(366, Math.max(1, Number.parseInt(req.query.days, 10) || 30));
    const docs = await Birthday.find({ userId: req.user._id }).lean();
    const enriched = docs
      .map((d) => ({
        ...d,
        ...getNextBirthdayInfo(d, {
          timezone: req.user.timezone,
          leapDayPreference: req.user.leapDayPreference,
        }),
      }))
      .filter((b) => b.daysUntil <= days)
      .sort((a, b) => a.daysUntil - b.daysUntil);

    res.json({ items: enriched, days });
  } catch (err) {
    next(err);
  }
});

export default router;
