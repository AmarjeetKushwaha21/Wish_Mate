import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { getEnv } from './config/env.js';
import { logger } from './utils/logger.js';
import { startReminderScheduler, stopReminderScheduler } from './jobs/reminderScheduler.js';

async function bootstrap() {
  const env = getEnv();

  if (env.isProd && !env.jwtSecret) {
    logger.error('JWT_SECRET is missing in production. Auth routes will fail until configured.');
  } else if (env.isProd && env.jwtSecret.length < 32) {
    logger.warn('JWT_SECRET is shorter than 32 characters. Use a 64-char random hex secret in production.');
  }

  let dbConnected = false;
  try {
    dbConnected = await connectDB(env.mongoUri);
  } catch (err) {
    logger.error('MongoDB connection failed at startup', { message: err?.message });
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`WishMate server listening on port ${env.port}`, {
      env: env.nodeEnv,
      dbConnected,
      emailProvider: env.email.provider,
      whatsappEnabled: env.whatsapp.enabled,
    });
  });

  if (dbConnected && !env.isTest) {
    startReminderScheduler();
  }

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    stopReminderScheduler();
    const forceTimer = setTimeout(() => {
      logger.warn('Forced exit after shutdown timeout');
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    server.close(async () => {
      await disconnectDB();
      clearTimeout(forceTimer);
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', {
      message: reason instanceof Error ? reason.message : String(reason),
    });
  });
}

bootstrap();
