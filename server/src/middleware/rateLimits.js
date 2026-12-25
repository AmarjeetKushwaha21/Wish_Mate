import rateLimit from 'express-rate-limit';

function makeLimiter({ windowMs, max, message, skipInTest = true }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => skipInTest && process.env.NODE_ENV === 'test',
    handler: (_req, res) => {
      res.status(429).json({
        error: message || 'Too many requests. Please try again later.',
        code: 'RATE_LIMITED',
      });
    },
  });
}

export const apiLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Too many requests. Please slow down and try again shortly.',
});

export const authLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please wait a few minutes.',
});

export const testNotificationLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Test notification limit reached. Please wait 15 minutes before sending another test.',
});

export const webhookLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 120,
  message: 'Webhook rate limit exceeded.',
});
