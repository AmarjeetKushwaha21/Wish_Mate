import jwt from 'jsonwebtoken';
import { getEnv, getJwtSecret } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';

export const SESSION_COOKIE_NAME = 'wishmate_session';

export function signSessionToken(userId, rememberMe = true) {
  const expiresIn = rememberMe ? '30d' : '1d';
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), { expiresIn });
}

export function setSessionCookie(res, token, rememberMe = true) {
  const { isProd } = getEnv();
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge,
    path: '/',
  });
}

export function clearSessionCookie(res) {
  const { isProd } = getEnv();
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  });
}

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token) {
      return next(new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED'));
    }

    let payload;
    try {
      payload = jwt.verify(token, getJwtSecret());
    } catch {
      return next(new AppError(401, 'Your session has expired. Please sign in again.', 'INVALID_SESSION'));
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new AppError(401, 'Account not found. Please sign in again.', 'UNAUTHORIZED'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
