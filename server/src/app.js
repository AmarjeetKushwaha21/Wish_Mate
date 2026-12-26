import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { getEnv } from './config/env.js';
import { getDbStatus } from './config/db.js';
import { apiLimiter } from './middleware/rateLimits.js';
import { csrfOriginCheck } from './middleware/csrfOrigin.js';
import { requireDb } from './middleware/requireDb.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import birthdayRoutes from './routes/birthdays.js';
import dashboardRoutes from './routes/dashboard.js';
import calendarRoutes from './routes/calendar.js';
import reminderRoutes from './routes/reminders.js';
import templateRoutes from './routes/templates.js';
import settingsRoutes from './routes/settings.js';
import accountRoutes from './routes/account.js';
import internalRoutes from './routes/internal.js';
import emailRoutes from './services/notification/channels/email/routes.js';
import whatsappRoutes, { webhookRouter as whatsappWebhookRouter } from './services/notification/channels/whatsapp/routes.js';

export function createApp() {
  const app = express();
  const env = getEnv();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (env.allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(cookieParser());

  // Capture raw body for Meta WhatsApp webhook HMAC-SHA256 signature verification
  app.use(
    express.json({
      limit: '1.5mb',
      verify(req, _res, buf) {
        if (req.originalUrl && req.originalUrl.startsWith('/api/webhooks/whatsapp')) {
          req.rawBody = buf;
        }
      },
    })
  );

  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  // Health endpoint (never crashes or exposes secrets)
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'wishmate-api',
      db: getDbStatus(),
      timezone: 'Asia/Kolkata',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', apiLimiter);
  app.use('/api', csrfOriginCheck);

  // Core API routes (fail fast with 503 if MongoDB is disconnected)
  app.use('/api/auth', requireDb, authRoutes);
  app.use('/api/birthdays', requireDb, birthdayRoutes);
  app.use('/api/dashboard', requireDb, dashboardRoutes);
  app.use('/api/calendar', requireDb, calendarRoutes);
  app.use('/api/reminders', requireDb, reminderRoutes);
  app.use('/api/templates', requireDb, templateRoutes);
  app.use('/api/settings', requireDb, settingsRoutes);
  app.use('/api/account', requireDb, accountRoutes);
  app.use('/api/internal', requireDb, internalRoutes);

  // Separate notification channel routes
  app.use('/api/notifications/email', requireDb, emailRoutes);
  app.use('/api/notifications/whatsapp', requireDb, whatsappRoutes);
  app.use('/api/webhooks/whatsapp', requireDb, whatsappWebhookRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
