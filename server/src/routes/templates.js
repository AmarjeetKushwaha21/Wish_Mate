import express from 'express';
import { z } from 'zod';
import { MessageTemplate } from '../models/MessageTemplate.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { TONES, TEMPLATE_LANGUAGES } from '../utils/constants.js';
import { SYSTEM_TEMPLATES } from '../seeds/seedTemplates.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { relationship, tone, language } = req.query;
    const filter = { $or: [{ isSystem: true }, { userId: req.user._id }] };
    if (relationship && relationship !== 'All') filter.relationship = String(relationship);
    if (tone && TONES.includes(tone)) filter.tone = String(tone);
    if (language && TEMPLATE_LANGUAGES.includes(language)) filter.language = String(language);

    let items = await MessageTemplate.find(filter).sort({ isSystem: 1, relationship: 1, title: 1 }).lean();

    // If database has not been seeded yet, fall back to built-in read-only templates list
    if (items.length === 0) {
      const fallback = SYSTEM_TEMPLATES.filter((t) => {
        if (relationship && relationship !== 'All' && t.relationship !== relationship) return false;
        if (tone && t.tone !== tone) return false;
        if (language && t.language !== language) return false;
        return true;
      }).map((t, idx) => ({ ...t, _id: `builtin-${idx}`, isSystem: true, readOnlyFallback: true }));
      items = fallback;
    }

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

const templateSchema = z.object({
  relationship: z.string().trim().min(1).max(60),
  tone: z.enum(TONES),
  language: z.enum(TEMPLATE_LANGUAGES).default('en'),
  title: z.string().trim().min(2).max(100),
  body: z.string().trim().min(5).max(1000),
});

router.post('/', validate(templateSchema), async (req, res, next) => {
  try {
    const created = await MessageTemplate.create({
      ...req.body,
      isSystem: false,
      userId: req.user._id,
    });
    res.status(201).json({ template: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate(templateSchema.partial()), async (req, res, next) => {
  try {
    const updated = await MessageTemplate.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id, isSystem: false },
      { $set: req.body },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Custom template not found.', code: 'NOT_FOUND' });
    }
    res.json({ template: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await MessageTemplate.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
      isSystem: false,
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Custom template not found.', code: 'NOT_FOUND' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
