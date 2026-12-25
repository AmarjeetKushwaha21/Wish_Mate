import express from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Birthday } from '../models/Birthday.js';
import { NotificationLog } from '../models/NotificationLog.js';
import { MessageTemplate } from '../models/MessageTemplate.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { validatePhotoDataUrl } from '../utils/imageValidate.js';
import { isValidTimezone } from '../services/birthday/dateUtils.js';
import { getAllChannelStatuses } from '../services/notification/registry.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  res.json({
    user: req.user.toSafeJSON(),
    channels: getAllChannelStatuses(),
  });
});

const settingsSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  photo: z.string().optional().nullable(),
  timezone: z.string().optional(),
  leapDayPreference: z.enum(['feb28', 'mar01']).optional(),
  defaultReminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  defaultChannel: z.enum(['email', 'whatsapp']).optional(),
  language: z.enum(['en', 'hi', 'hinglish']).optional(),
  theme: z.enum(['light', 'dark']).optional(),
  quietHours: z
    .object({
      enabled: z.boolean(),
      start: z.string().regex(/^\d{2}:\d{2}$/),
      end: z.string().regex(/^\d{2}:\d{2}$/),
    })
    .optional(),
});

router.patch('/', validate(settingsSchema), async (req, res, next) => {
  try {
    const update = {};
    const body = req.body;

    if (body.fullName !== undefined) update.fullName = body.fullName;
    if (body.timezone !== undefined) {
      if (!isValidTimezone(body.timezone)) {
        return res.status(400).json({ error: 'Invalid timezone identifier.', code: 'INVALID_TIMEZONE' });
      }
      update.timezone = body.timezone;
    }
    if (body.photo !== undefined) {
      const check = validatePhotoDataUrl(body.photo);
      if (!check.ok) {
        return res.status(400).json({ error: check.error, code: 'INVALID_PHOTO' });
      }
      update.photo = check.value;
    }
    if (body.leapDayPreference !== undefined) update.leapDayPreference = body.leapDayPreference;
    if (body.defaultReminderTime !== undefined) update.defaultReminderTime = body.defaultReminderTime;
    if (body.defaultChannel !== undefined) update.defaultChannel = body.defaultChannel;
    if (body.language !== undefined) update.language = body.language;
    if (body.theme !== undefined) update.theme = body.theme;
    if (body.quietHours !== undefined) update.quietHours = body.quietHours;

    const updated = await User.findOneAndUpdate({ _id: req.user._id }, { $set: update }, { new: true });
    res.json({ user: updated.toSafeJSON(), message: 'Settings updated.' });
  } catch (err) {
    next(err);
  }
});

router.get('/export', async (req, res, next) => {
  try {
    const [birthdays, logs, templates] = await Promise.all([
      Birthday.find({ userId: req.user._id }).lean(),
      NotificationLog.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(500).lean(),
      MessageTemplate.find({ userId: req.user._id, isSystem: false }).lean(),
    ]);

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="wishmate-account-export.json"');
    res.send(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          profile: req.user.toSafeJSON(),
          birthdays,
          notificationLogs: logs,
          customTemplates: templates,
        },
        null,
        2
      )
    );
  } catch (err) {
    next(err);
  }
});

export default router;
