import { getEnv } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const EXEMPT_PREFIXES = ['/api/webhooks/whatsapp', '/api/internal/run-reminders'];

/**
 * CSRF protection via strict Origin / Referer verification on state-changing requests.
 * Webhook and internal cron endpoints use cryptographic/shared-secret auth instead.
 */
export function csrfOriginCheck(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const fullPath = `${req.baseUrl || ''}${req.path || ''}`;
  if (EXEMPT_PREFIXES.some((prefix) => fullPath.startsWith(prefix) || req.originalUrl.startsWith(prefix))) {
    return next();
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const { allowedOrigins, isProd, isTest } = getEnv();

  // In automated Supertest calls or same-origin tools without Origin/Referer header
  if (!origin && !referer) {
    if (isTest || !isProd) return next();
    // Require Origin or Referer on browser state-changing requests in production
    return next(new AppError(403, 'Missing request Origin header.', 'CSRF_ORIGIN_MISSING'));
  }

  let candidate = '';
  try {
    if (origin) {
      candidate = new URL(origin).origin;
    } else if (referer) {
      candidate = new URL(referer).origin;
    }
  } catch {
    return next(new AppError(403, 'Invalid request Origin header.', 'CSRF_ORIGIN_INVALID'));
  }

  const hostOrigin = `${req.protocol}://${req.get('host')}`;
  if (candidate === hostOrigin || allowedOrigins.includes(candidate)) {
    return next();
  }

  return next(new AppError(403, 'Cross-origin request blocked.', 'CSRF_ORIGIN_MISMATCH'));
}
