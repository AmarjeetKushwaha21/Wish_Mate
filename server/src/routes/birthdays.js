import express from 'express';
import { z } from 'zod';
import { Birthday } from '../models/Birthday.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { RELATIONSHIPS, CHANNELS, buildDefaultReminders } from '../utils/constants.js';
import { normalizeE164 } from '../utils/phone.js';
import { validatePhotoDataUrl } from '../utils/imageValidate.js';
import { isValidBirthdayDate, getNextBirthdayInfo } from '../services/birthday/dateUtils.js';
import { previewCsvImport, exportBirthdaysToCsv, buildSampleCsv } from '../services/birthday/csvService.js';
import { exportBirthdaysToIcs } from '../services/birthday/icsService.js';
import { cancelPendingJobsForBirthday } from '../services/reminder/schedulerService.js';

const router = express.Router();
router.use(requireAuth);

const reminderRuleSchema = z.object({
  daysBefore: z.number().int().min(0).max(60),
  channel: z.enum(CHANNELS).default('email'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:mm.').default('09:00'),
  enabled: z.boolean().default(true),
});

const birthdayBaseSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(120),
  birthDay: z.coerce.number().int().min(1).max(31),
  birthMonth: z.coerce.number().int().min(1).max(12),
  birthYear: z.union([z.coerce.number().int().min(1900).max(2200), z.null(), z.literal('')]).optional(),
  relationship: z.enum(RELATIONSHIPS).default('Other'),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().trim().email('Enter a valid email address.').optional().nullable().or(z.literal('')),
  waWishOptIn: z.boolean().optional().default(false),
  photo: z.string().optional().nullable(),
  notes: z.string().max(1500).optional().default(''),
  giftIdeas: z.string().max(1000).optional().default(''),
  favoriteCake: z.string().max(200).optional().default(''),
  favoriteColor: z.string().max(100).optional().default(''),
  customWish: z.string().max(1000).optional().default(''),
  reminders: z.array(reminderRuleSchema).max(20).optional(),
  remindersEnabled: z.boolean().optional().default(true),
});

function enrichBirthday(doc, user) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const info = getNextBirthdayInfo(plain, {
    timezone: user.timezone,
    leapDayPreference: user.leapDayPreference,
  });
  return {
    ...plain,
    ...info,
  };
}

// --- Static routes MUST be defined before /:id ---

router.get('/import/sample', (_req, res) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="wishmate-sample.csv"');
  res.send(buildSampleCsv());
});

const importSchema = z.object({
  csv: z.string().min(1, 'CSV content is required.'),
  skipDuplicates: z.boolean().optional().default(true),
});

router.post('/import/preview', validate(importSchema), async (req, res, next) => {
  try {
    const existing = await Birthday.find({ userId: req.user._id }).select('name birthDay birthMonth').lean();
    const preview = previewCsvImport(
      req.body.csv,
      existing,
      req.user.whatsappSettings?.countryCode || '+91'
    );
    if (preview.error) {
      return res.status(400).json({ error: preview.error, code: 'CSV_ERROR' });
    }
    return res.json(preview);
  } catch (err) {
    return next(err);
  }
});

router.post('/import', validate(importSchema), async (req, res, next) => {
  try {
    const existing = await Birthday.find({ userId: req.user._id }).select('name birthDay birthMonth').lean();
    const preview = previewCsvImport(
      req.body.csv,
      existing,
      req.user.whatsappSettings?.countryCode || '+91'
    );
    if (preview.error) {
      return res.status(400).json({ error: preview.error, code: 'CSV_ERROR' });
    }

    const toInsert = preview.valid.filter((row) => !(req.body.skipDuplicates && row.isDuplicate));
    const defaultTime = req.user.defaultReminderTime || '09:00';
    const defaultChannel = req.user.defaultChannel || 'email';

    const docs = toInsert.map((row) => ({
      userId: req.user._id,
      name: row.name,
      birthDay: row.birthDay,
      birthMonth: row.birthMonth,
      birthYear: row.birthYear,
      relationship: row.relationship,
      phoneE164: row.phoneE164,
      email: row.email,
      reminders: buildDefaultReminders(row.relationship, defaultTime, defaultChannel),
      remindersEnabled: true,
    }));

    if (docs.length > 0) {
      await Birthday.insertMany(docs);
    }

    return res.status(201).json({
      imported: docs.length,
      skippedDuplicates: preview.valid.length - docs.length,
      errors: preview.errors,
      message: `Imported ${docs.length} birthdays.`,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/export/csv', async (req, res, next) => {
  try {
    const list = await Birthday.find({ userId: req.user._id }).sort({ birthMonth: 1, birthDay: 1 }).lean();
    const csv = exportBirthdaysToCsv(list);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="wishmate-birthdays.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/export/ics', async (req, res, next) => {
  try {
    const list = await Birthday.find({ userId: req.user._id }).sort({ birthMonth: 1, birthDay: 1 }).lean();
    const ics = exportBirthdaysToIcs(list);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="wishmate-birthdays.ics"');
    res.send(ics);
  } catch (err) {
    next(err);
  }
});

// --- List & Create ---

router.get('/', async (req, res, next) => {
  try {
    const { search = '', relationship = '', sort = 'upcoming', page = '1', limit = '20' } = req.query;
    const query = { userId: req.user._id };

    if (relationship && RELATIONSHIPS.includes(relationship)) {
      query.relationship = relationship;
    }
    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { relationship: { $regex: escaped, $options: 'i' } },
        { notes: { $regex: escaped, $options: 'i' } },
      ];
    }

    const docs = await Birthday.find(query).lean();
    let enriched = docs.map((d) => enrichBirthday(d, req.user));

    if (sort === 'name') {
      enriched.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'month') {
      enriched.sort((a, b) => a.birthMonth - b.birthMonth || a.birthDay - b.birthDay);
    } else if (sort === 'recent') {
      enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      enriched.sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name));
    }

    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const total = enriched.length;
    const items = enriched.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.json({
      items,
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

router.post('/', validate(birthdayBaseSchema), async (req, res, next) => {
  try {
    const data = req.body;
    const birthYear = data.birthYear === '' || data.birthYear === undefined ? null : data.birthYear;

    if (!isValidBirthdayDate(data.birthDay, data.birthMonth, birthYear)) {
      return res.status(400).json({
        error: 'Invalid birthday date. Check the day, month, and leap year.',
        code: 'INVALID_DATE',
      });
    }

    let phoneE164 = null;
    if (data.phone && data.phone.trim()) {
      phoneE164 = normalizeE164(data.phone, req.user.whatsappSettings?.countryCode || '+91');
      if (!phoneE164) {
        return res.status(400).json({
          error: 'Enter a valid phone number in E.164 format (default country code +91).',
          code: 'INVALID_PHONE',
        });
      }
    }

    const photoCheck = validatePhotoDataUrl(data.photo);
    if (!photoCheck.ok) {
      return res.status(400).json({ error: photoCheck.error, code: 'INVALID_PHOTO' });
    }

    // Warn on similar name + same date without blocking or auto-merging
    const sameDate = await Birthday.find({
      userId: req.user._id,
      birthDay: data.birthDay,
      birthMonth: data.birthMonth,
    })
      .select('name')
      .lean();
    const similarWarning = sameDate.some(
      (b) => b.name.toLowerCase().trim() === data.name.toLowerCase().trim() ||
        b.name.toLowerCase().includes(data.name.toLowerCase()) ||
        data.name.toLowerCase().includes(b.name.toLowerCase())
    );

    const reminders =
      Array.isArray(data.reminders) && data.reminders.length > 0
        ? data.reminders
        : buildDefaultReminders(
            data.relationship,
            req.user.defaultReminderTime || '09:00',
            req.user.defaultChannel || 'email'
          );

    const birthday = await Birthday.create({
      userId: req.user._id,
      name: data.name,
      birthDay: data.birthDay,
      birthMonth: data.birthMonth,
      birthYear,
      relationship: data.relationship,
      phoneE164,
      email: data.email || null,
      waWishOptIn: Boolean(data.waWishOptIn),
      photo: photoCheck.value,
      notes: data.notes,
      giftIdeas: data.giftIdeas,
      favoriteCake: data.favoriteCake,
      favoriteColor: data.favoriteColor,
      customWish: data.customWish,
      reminders,
      remindersEnabled: data.remindersEnabled,
    });

    return res.status(201).json({
      birthday: enrichBirthday(birthday, req.user),
      duplicateWarning: similarWarning
        ? 'Another contact with a similar name shares this birthday date.'
        : null,
    });
  } catch (err) {
    return next(err);
  }
});

// --- Single record routes (strictly filtered by userId; 404 for other users) ---

router.get('/:id', async (req, res, next) => {
  try {
    const birthday = await Birthday.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!birthday) {
      return res.status(404).json({ error: 'Birthday not found.', code: 'NOT_FOUND' });
    }
    return res.json({ birthday: enrichBirthday(birthday, req.user) });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', validate(birthdayBaseSchema.partial()), async (req, res, next) => {
  try {
    const existing = await Birthday.findOne({ _id: req.params.id, userId: req.user._id });
    if (!existing) {
      return res.status(404).json({ error: 'Birthday not found.', code: 'NOT_FOUND' });
    }

    const data = req.body;
    const nextDay = data.birthDay ?? existing.birthDay;
    const nextMonth = data.birthMonth ?? existing.birthMonth;
    const nextYear =
      data.birthYear === undefined ? existing.birthYear : data.birthYear === '' ? null : data.birthYear;

    if (!isValidBirthdayDate(nextDay, nextMonth, nextYear)) {
      return res.status(400).json({
        error: 'Invalid birthday date. Check the day, month, and leap year.',
        code: 'INVALID_DATE',
      });
    }

    if (data.phone !== undefined) {
      if (!data.phone || !data.phone.trim()) {
        existing.phoneE164 = null;
      } else {
        const normalized = normalizeE164(data.phone, req.user.whatsappSettings?.countryCode || '+91');
        if (!normalized) {
          return res.status(400).json({
            error: 'Enter a valid phone number in E.164 format.',
            code: 'INVALID_PHONE',
          });
        }
        existing.phoneE164 = normalized;
      }
    }

    if (data.photo !== undefined) {
      const photoCheck = validatePhotoDataUrl(data.photo);
      if (!photoCheck.ok) {
        return res.status(400).json({ error: photoCheck.error, code: 'INVALID_PHOTO' });
      }
      existing.photo = photoCheck.value;
    }

    if (data.name !== undefined) existing.name = data.name;
    existing.birthDay = nextDay;
    existing.birthMonth = nextMonth;
    existing.birthYear = nextYear;
    if (data.relationship !== undefined) existing.relationship = data.relationship;
    if (data.email !== undefined) existing.email = data.email || null;
    if (data.waWishOptIn !== undefined) existing.waWishOptIn = data.waWishOptIn;
    if (data.notes !== undefined) existing.notes = data.notes;
    if (data.giftIdeas !== undefined) existing.giftIdeas = data.giftIdeas;
    if (data.favoriteCake !== undefined) existing.favoriteCake = data.favoriteCake;
    if (data.favoriteColor !== undefined) existing.favoriteColor = data.favoriteColor;
    if (data.customWish !== undefined) existing.customWish = data.customWish;
    if (data.reminders !== undefined) existing.reminders = data.reminders;
    if (data.remindersEnabled !== undefined) existing.remindersEnabled = data.remindersEnabled;

    await existing.save();

    // Cancel stale pending jobs so updated date/schedule recalculates cleanly
    await cancelPendingJobsForBirthday(req.user._id, existing._id);

    return res.json({ birthday: enrichBirthday(existing, req.user) });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Birthday.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ error: 'Birthday not found.', code: 'NOT_FOUND' });
    }
    await cancelPendingJobsForBirthday(req.user._id, deleted._id);
    return res.json({ ok: true, message: 'Birthday deleted.' });
  } catch (err) {
    return next(err);
  }
});

const memorySchema = z.object({
  year: z.coerce.number().int().min(1900).max(2200),
  gift: z.string().max(300).optional().default(''),
  cake: z.string().max(200).optional().default(''),
  celebration: z.string().max(500).optional().default(''),
  notes: z.string().max(1000).optional().default(''),
});

router.post('/:id/memories', validate(memorySchema), async (req, res, next) => {
  try {
    const birthday = await Birthday.findOne({ _id: req.params.id, userId: req.user._id });
    if (!birthday) {
      return res.status(404).json({ error: 'Birthday not found.', code: 'NOT_FOUND' });
    }
    birthday.memories.push(req.body);
    birthday.memories.sort((a, b) => b.year - a.year);
    await birthday.save();
    return res.status(201).json({ birthday: enrichBirthday(birthday, req.user) });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id/memories/:memoryId', async (req, res, next) => {
  try {
    const birthday = await Birthday.findOne({ _id: req.params.id, userId: req.user._id });
    if (!birthday) {
      return res.status(404).json({ error: 'Birthday not found.', code: 'NOT_FOUND' });
    }
    birthday.memories = birthday.memories.filter((m) => String(m._id) !== req.params.memoryId);
    await birthday.save();
    return res.json({ birthday: enrichBirthday(birthday, req.user) });
  } catch (err) {
    return next(err);
  }
});

export default router;
