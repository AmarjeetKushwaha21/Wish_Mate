import express from 'express';
import { Birthday } from '../models/Birthday.js';
import { requireAuth } from '../middleware/auth.js';
import { RELATIONSHIPS } from '../utils/constants.js';
import { getBirthdayDateInYear, getNextBirthdayInfo, safeZone } from '../services/birthday/dateUtils.js';

const router = express.Router();
router.use(requireAuth);

router.get('/birthdays', async (req, res, next) => {
  try {
    const tz = safeZone(req.user.timezone);
    const year = Number.parseInt(req.query.year, 10) || new Date().getUTCFullYear();
    const relationship = req.query.relationship;

    const query = { userId: req.user._id };
    if (relationship && RELATIONSHIPS.includes(relationship)) {
      query.relationship = relationship;
    }

    const docs = await Birthday.find(query).lean();
    const items = docs
      .map((d) => {
        const occ = getBirthdayDateInYear(d.birthDay, d.birthMonth, year, tz, req.user.leapDayPreference);
        const info = getNextBirthdayInfo(d, { timezone: tz, leapDayPreference: req.user.leapDayPreference });
        return {
          ...d,
          ...info,
          calendarDate: occ.toISODate(),
          calendarDay: occ.day,
          calendarMonth: occ.month,
        };
      })
      .sort((a, b) => a.calendarMonth - b.calendarMonth || a.calendarDay - b.calendarDay);

    res.json({ year, timezone: tz, items });
  } catch (err) {
    next(err);
  }
});

export default router;
