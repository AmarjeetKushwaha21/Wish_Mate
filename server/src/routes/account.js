import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Birthday } from '../models/Birthday.js';
import { ReminderJob } from '../models/ReminderJob.js';
import { NotificationLog } from '../models/NotificationLog.js';
import { AuthToken } from '../models/AuthToken.js';
import { MessageTemplate } from '../models/MessageTemplate.js';
import { requireAuth, clearSessionCookie } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();
router.use(requireAuth);

const deleteSchema = z.object({
  password: z.string().min(1, 'Password confirmation is required.'),
});

router.delete('/', validate(deleteSchema), async (req, res, next) => {
  try {
    const userWithPw = await User.findById(req.user._id).select('+passwordHash');
    if (!userWithPw) {
      return res.status(404).json({ error: 'Account not found.', code: 'NOT_FOUND' });
    }

    const ok = await bcrypt.compare(req.body.password, userWithPw.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Incorrect password.', code: 'INVALID_PASSWORD' });
    }

    const userId = req.user._id;
    await Promise.all([
      Birthday.deleteMany({ userId }),
      ReminderJob.deleteMany({ userId }),
      NotificationLog.deleteMany({ userId }),
      AuthToken.deleteMany({ userId }),
      MessageTemplate.deleteMany({ userId, isSystem: false }),
      User.deleteOne({ _id: userId }),
    ]);

    clearSessionCookie(res);
    return res.json({ ok: true, message: 'Your account and all personal data have been permanently deleted.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
