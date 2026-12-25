import cron from 'node-cron';
import { runReminderCycle } from '../services/reminder/schedulerService.js';
import { logger } from '../utils/logger.js';

let scheduledTask = null;
let cycleRunning = false;

export async function triggerReminderCycle(source = 'cron') {
  if (cycleRunning) {
    logger.info(`Reminder cycle skipped (${source}): previous run still active.`);
    return { skipped: true };
  }
  cycleRunning = true;
  try {
    const result = await runReminderCycle();
    logger.info(`Reminder cycle completed (${source})`, result);
    return result;
  } catch (err) {
    logger.error(`Reminder cycle failed (${source})`, { message: err?.message });
    return { error: err?.message };
  } finally {
    cycleRunning = false;
  }
}

export function startReminderScheduler() {
  if (scheduledTask) return;
  scheduledTask = cron.schedule('*/5 * * * *', () => {
    triggerReminderCycle('node-cron');
  });
  logger.info('Reminder scheduler started (every 5 minutes)');
}

export function stopReminderScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
