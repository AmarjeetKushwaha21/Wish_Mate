import mongoose from 'mongoose';

/**
 * Returns HTTP 503 immediately when MongoDB is not connected so API calls
 * fail fast instead of hanging on Mongoose's command buffer timeout.
 */
export function requireDb(req, res, next) {
  if (req.path === '/health' || req.originalUrl === '/api/health') {
    return next();
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is currently unavailable. Please check server configuration and try again.',
      code: 'DB_UNAVAILABLE',
    });
  }
  return next();
}
