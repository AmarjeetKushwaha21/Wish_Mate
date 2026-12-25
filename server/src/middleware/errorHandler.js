import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err, _req, res, _next) {
  // Zod validation error
  if (err?.name === 'ZodError') {
    return res.status(400).json({
      error: err.issues?.[0]?.message || 'Validation failed.',
      code: 'VALIDATION_ERROR',
      details: err.issues?.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  // Mongoose invalid ObjectId
  if (err?.name === 'CastError' && err?.kind === 'ObjectId') {
    return res.status(404).json({
      error: 'Record not found.',
      code: 'NOT_FOUND',
    });
  }

  // Duplicate key
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    return res.status(409).json({
      error: `A record with that ${field} already exists.`,
      code: 'DUPLICATE_KEY',
    });
  }

  // Invalid JSON body
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Malformed JSON request body.',
      code: 'INVALID_JSON',
    });
  }

  if (err?.statusCode && err.statusCode >= 400 && err.statusCode < 600) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code || 'ERROR',
      ...(err.details ? { details: err.details } : {}),
    });
  }

  logger.error('Unhandled server error', { name: err?.name, message: err?.message });
  return res.status(500).json({
    error: 'An unexpected error occurred. Please try again later.',
    code: 'INTERNAL_ERROR',
  });
}
