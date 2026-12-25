import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { getEnv } from './config/env.js';
import { logger } from './utils/logger.js';
import { startReminderScheduler, stopReminderScheduler } from './jobs/reminderScheduler.js';

async function bootstrap() {
  const env = getEnv();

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
    });
  });

  if (dbConnected && !env.isTest) {
    startReminderScheduler();
  }

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    stopReminderScheduler();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap();
