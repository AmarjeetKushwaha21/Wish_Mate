import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { AuthToken } from '../models/AuthToken.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimits.js';
import { requireAuth, signSessionToken, setSessionCookie, clearSessionCookie } from '../middleware/auth.js';
import { generateRandomToken, sha256Hex } from '../utils/crypto.js';
import { getEnv } from '../config/env.js';
import { sendAuthEmail } from '../services/notification/channels/email/service.js';

const router = express.Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(100),
  email: z.string().trim().email('Enter a valid email address.').max(160).toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  confirmPassword: z.string().optional(),
  acceptTerms: z.boolean().refine((v) => v === true, 'You must accept the Terms and Privacy Policy.'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
  rememberMe: z.boolean().optional().default(true),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
});

const resetSchema = z.object({
  token: z.string().min(10, 'Invalid reset token.'),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

const verifySchema = z.object({
  token: z.string().min(10, 'Invalid verification token.'),
});

router.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { fullName, email, password, confirmPassword } = req.body;
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.', code: 'PASSWORD_MISMATCH' });
    }

    const existing = await User.findOne({ email }).select('_id').lean();
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists. Try signing in instead.',
        code: 'EMAIL_IN_USE',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName,
      email,
      passwordHash,
      acceptedTermsAt: new Date(),
      emailVerified: false,
      timezone: 'Asia/Kolkata',
      leapDayPreference: 'feb28',
    });

    // Generate single-use email verification token
    const rawToken = generateRandomToken(32);
    await AuthToken.create({
      userId: user._id,
      tokenHash: sha256Hex(rawToken),
      type: 'verify_email',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const { clientUrl } = getEnv();
    const verifyUrl = `${clientUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
    // Fire verification email safely (never block registration if email is unconfigured or fails)
    sendAuthEmail({ type: 'verify_email', to: user.email, name: user.fullName, link: verifyUrl }).catch(() => {});

    const jwtToken = signSessionToken(user._id, true);
    setSessionCookie(res, jwtToken, true);

    return res.status(201).json({
      user: user.toSafeJSON(),
      message: 'Account created! Please verify your email address to enable email reminders.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');

    // Neutral error message so login does not reveal whether an email exists
    const invalidMsg = 'Invalid email or password.';
    if (!user) {
      return res.status(401).json({ error: invalidMsg, code: 'INVALID_CREDENTIALS' });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: invalidMsg, code: 'INVALID_CREDENTIALS' });
    }

    const jwtToken = signSessionToken(user._id, rememberMe);
    setSessionCookie(res, jwtToken, rememberMe);

    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true, message: 'Signed out successfully.' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.post('/forgot-password', authLimiter, validate(forgotSchema), async (req, res, next) => {
  try {
    const { email } = req.body;
    const neutral = 'If an account matches that email address, a password reset link has been sent.';
    const user = await User.findOne({ email });

    if (user) {
      await AuthToken.deleteMany({ userId: user._id, type: 'reset_password', usedAt: null });
      const rawToken = generateRandomToken(32);
      await AuthToken.create({
        userId: user._id,
        tokenHash: sha256Hex(rawToken),
        type: 'reset_password',
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });

      const { clientUrl } = getEnv();
      const resetUrl = `${clientUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
      sendAuthEmail({ type: 'reset_password', to: user.email, name: user.fullName, link: resetUrl }).catch(() => {});
    }

    return res.json({ message: neutral });
  } catch (err) {
    return next(err);
  }
});

router.post('/reset-password', authLimiter, validate(resetSchema), async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const tokenHash = sha256Hex(token);

    const record = await AuthToken.findOneAndUpdate(
      {
        tokenHash,
        type: 'reset_password',
        usedAt: null,
        expiresAt: { $gt: new Date() },
      },
      { $set: { usedAt: new Date() } },
      { new: true }
    );

    if (!record) {
      return res.status(400).json({
        error: 'This password reset link is invalid or has expired.',
        code: 'INVALID_TOKEN',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await User.updateOne({ _id: record.userId }, { $set: { passwordHash } });

    return res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify-email', authLimiter, validate(verifySchema), async (req, res, next) => {
  try {
    const tokenHash = sha256Hex(req.body.token);
    const record = await AuthToken.findOneAndUpdate(
      {
        tokenHash,
        type: 'verify_email',
        usedAt: null,
        expiresAt: { $gt: new Date() },
      },
      { $set: { usedAt: new Date() } },
      { new: true }
    );

    if (!record) {
      return res.status(400).json({
        error: 'This verification link is invalid or has expired.',
        code: 'INVALID_TOKEN',
      });
    }

    await User.updateOne(
      { _id: record.userId },
      { $set: { emailVerified: true, emailVerifiedAt: new Date() } }
    );

    return res.json({ ok: true, message: 'Your email address has been verified.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
