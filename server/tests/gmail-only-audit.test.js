import mongoose from 'mongoose';
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { DateTime } from 'luxon';
import { createApp } from '../src/app.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';
import { User } from '../src/models/User.js';
import { Birthday } from '../src/models/Birthday.js';
import { ReminderJob } from '../src/models/ReminderJob.js';
import { NotificationLog } from '../src/models/NotificationLog.js';
import { AuthToken } from '../src/models/AuthToken.js';
import { sha256Hex } from '../src/utils/crypto.js';
import { computeReminderSchedule } from '../src/services/birthday/dateUtils.js';
import { generateDueJobs, processDueJobs } from '../src/services/reminder/schedulerService.js';
import { setEmailTransportForTest } from '../src/services/notification/channels/email/service.js';

const app = createApp();

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(() => {
  process.env.EMAIL_PROVIDER = 'console';
  process.env.GMAIL_USER = '';
  process.env.GMAIL_APP_PASSWORD = '';
  process.env.GMAIL_DAILY_LIMIT = '450';
  process.env.WHATSAPP_ENABLED = 'false';
  process.env.WHATSAPP_ACCESS_TOKEN = '';
  process.env.WHATSAPP_PHONE_NUMBER_ID = '';
  process.env.CRON_SECRET = 'test-cron-secret-key';
  return clearTestDb();
});
afterEach(() => {
  setEmailTransportForTest(null);
});

function enableMockGmail(limit = '450') {
  process.env.EMAIL_PROVIDER = 'gmail';
  process.env.GMAIL_USER = 'wishmate-test@example.com';
  process.env.GMAIL_APP_PASSWORD = 'abcd efgh ijkl mnop';
  process.env.GMAIL_DAILY_LIMIT = limit;
}

async function registerAgent(email = 'gmail@example.com', fullName = 'Gmail Tester') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    fullName,
    email,
    password: 'StrongPassword123!',
    confirmPassword: 'StrongPassword123!',
    acceptTerms: true,
  });
  return { agent, user: res.body.user };
}

describe('Gmail-only active channel audit & production readiness', () => {
  it('verifies email end-to-end with missing WhatsApp creds and handles console/gmail modes accurately', async () => {
    const { agent, user } = await registerAgent();

    // Console mode -> SIMULATED, never claims real send
    const simRes = await agent.post('/api/notifications/email/verify-request').expect(200);
    expect(simRes.body.simulated).toBe(true);
    expect(simRes.body.message).toContain('SIMULATED');

    // Gmail mode WITHOUT credentials -> 503 CHANNEL_NOT_CONFIGURED (never silent 200)
    process.env.EMAIL_PROVIDER = 'gmail';
    const unconfRes = await agent.post('/api/notifications/email/verify-request');
    expect(unconfRes.status).toBe(503);
    expect(unconfRes.body.code).toBe('CHANNEL_NOT_CONFIGURED');

    // Gmail mode WITH mock transport -> sends real-shaped verification email & confirms token
    enableMockGmail();
    const sent = [];
    setEmailTransportForTest({
      sendMail: async (msg) => {
        sent.push(msg);
        return { messageId: 'gmail-verify-1' };
      },
    });
    const realRes = await agent.post('/api/notifications/email/verify-request').expect(200);
    expect(realRes.body.simulated).toBe(false);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('gmail@example.com');
    expect(sent[0].text).toContain('/verify-email?token=');

    // Extract single-use token from email text
    const match = sent[0].text.match(/token=([A-Za-z0-9]+)/);
    expect(match).toBeTruthy();
    const verifyRes = await request(app).post('/api/auth/verify-email').send({ token: match[1] }).expect(200);
    expect(verifyRes.body.ok).toBe(true);

    // Second use rejected
    await request(app).post('/api/auth/verify-email').send({ token: match[1] }).expect(400);

    const refreshed = await User.findById(user.id);
    expect(refreshed.emailVerified).toBe(true);
  });

  it('handles test email verification gate, success, auth failure, and unknown_outcome timeout', async () => {
    const { agent, user } = await registerAgent('testmail@example.com');

    // Unverified -> 400
    await agent.post('/api/notifications/email/test').expect(400);

    await User.updateOne({ _id: user.id }, { $set: { emailVerified: true } });

    // Console mode -> 503
    await agent.post('/api/notifications/email/test').expect(503);

    // Gmail mock success -> status "sent" (never "delivered")
    enableMockGmail();
    setEmailTransportForTest({
      sendMail: async () => ({ messageId: 'gmail-test-ok' }),
    });
    const okRes = await agent.post('/api/notifications/email/test').expect(200);
    expect(okRes.body.status).toBe('sent');

    // Gmail mock timeout -> 504 UNKNOWN_OUTCOME preserved in NotificationLog
    setEmailTransportForTest({
      sendMail: async () => {
        const err = new Error('Socket timeout');
        err.code = 'ETIMEDOUT';
        throw err;
      },
    });
    const timeoutRes = await agent.post('/api/notifications/email/test');
    expect(timeoutRes.status).toBe(504);
    expect(timeoutRes.body.code).toBe('UNKNOWN_OUTCOME');

    const latestLog = await NotificationLog.findOne({ userId: user.id, type: 'test' }).sort({ createdAt: -1 });
    expect(latestLog.status).toBe('unknown_outcome');

    // Gmail mock auth error -> 502 safe message
    setEmailTransportForTest({
      sendMail: async () => {
        const err = new Error('Invalid login');
        err.responseCode = 535;
        throw err;
      },
    });
    const authRes = await agent.post('/api/notifications/email/test');
    expect(authRes.status).toBe(502);
    expect(authRes.body.error).toContain('authentication failed');
  });

  it('skips unverified/disabled owners, enforces daily cap deferral, and regenerates jobs after birthday edit', async () => {
    enableMockGmail('1'); // Cap = 1 email/day for test
    const sent = [];
    setEmailTransportForTest({
      sendMail: async (msg) => {
        sent.push(msg);
        return { messageId: `gmail-rem-${sent.length}` };
      },
    });

    const { agent, user } = await registerAgent('sched@example.com');
    // Ignore the fire-and-forget registration verification email
    await new Promise((r) => setTimeout(r, 50));
    sent.length = 0;

    const nowLocal = DateTime.fromISO('2027-03-10T09:05:00', { zone: 'Asia/Kolkata' });

    const b1Res = await agent.post('/api/birthdays').send({
      name: 'Mom',
      birthDay: 10,
      birthMonth: 3,
      relationship: 'Parents',
      reminders: [{ daysBefore: 0, channel: 'email', time: '09:00', enabled: true }],
    }).expect(201);

    // Unverified owner -> job skipped
    await generateDueJobs({ now: nowLocal.toJSDate() });
    const procUnverified = await processDueJobs({ now: nowLocal.toJSDate() });
    expect(procUnverified.skipped).toBe(1);
    expect(sent).toHaveLength(0);

    // Verify owner & reset skipped job; test edit regeneration
    await User.updateOne({ _id: user.id }, { $set: { emailVerified: true } });
    await ReminderJob.deleteMany({});

    // Generate pending job at 09:00, then edit birthday reminder time to 08:30 -> MUST regenerate cleanly!
    await generateDueJobs({ now: nowLocal.toJSDate() });
    expect(await ReminderJob.countDocuments({ userId: user.id, status: 'pending' })).toBe(1);

    await agent.patch(`/api/birthdays/${b1Res.body.birthday._id}`).send({
      reminders: [{ daysBefore: 0, channel: 'email', time: '08:30', enabled: true }],
    }).expect(200);
    expect(await ReminderJob.countDocuments({ userId: user.id, status: 'pending' })).toBe(0);

    await generateDueJobs({ now: nowLocal.toJSDate() });
    const regenerated = await ReminderJob.findOne({ userId: user.id, status: 'pending' });
    expect(regenerated).toBeTruthy();
    // 08:30 IST == 03:00 UTC
    expect(regenerated.scheduledAt.toISOString()).toBe('2027-03-10T03:00:00.000Z');

    // Add second birthday due same day -> first sends, second defers due to cap=1
    await agent.post('/api/birthdays').send({
      name: 'Dad',
      birthDay: 10,
      birthMonth: 3,
      relationship: 'Parents',
      reminders: [{ daysBefore: 0, channel: 'email', time: '09:00', enabled: true }],
    }).expect(201);

    await generateDueJobs({ now: nowLocal.toJSDate() });
    const proc = await processDueJobs({ now: nowLocal.toJSDate() });
    expect(proc.sent).toBe(1);
    expect(proc.deferred).toBe(1);
    expect(sent).toHaveLength(1);
    expect(sent[0].html).toContain('Mom');

    // Disabled email owner skips future reminders
    await agent.patch('/api/notifications/email/preferences').send({ enabled: false }).expect(200);
    await ReminderJob.updateMany({ status: 'deferred' }, { $set: { nextAttemptAt: nowLocal.toJSDate() } });
    const procDisabled = await processDueJobs({ now: nowLocal.toJSDate() });
    expect(procDisabled.skipped).toBe(1);
    expect(sent).toHaveLength(1);
  });

  it('computes accurate schedules across Asia/Kolkata and America/New_York timezones', () => {
    const ist = computeReminderSchedule({
      birthDay: 15,
      birthMonth: 6,
      occurrenceYear: 2027,
      daysBefore: 0,
      time: '09:00',
      timezone: 'Asia/Kolkata',
    });
    const ny = computeReminderSchedule({
      birthDay: 15,
      birthMonth: 6,
      occurrenceYear: 2027,
      daysBefore: 0,
      time: '09:00',
      timezone: 'America/New_York',
    });
    // 09:00 IST = 03:30 UTC; 09:00 EDT (UTC-4) = 13:00 UTC
    expect(ist.scheduledAtUtc.toISOString()).toBe('2027-06-15T03:30:00.000Z');
    expect(ny.scheduledAtUtc.toISOString()).toBe('2027-06-15T13:00:00.000Z');
  });

  it('blocks retries on unknown_outcome and unconfigured WhatsApp jobs', async () => {
    const { agent, user } = await registerAgent('retry@example.com');
    const bday = await Birthday.create({
      userId: user.id,
      name: 'Friend',
      birthDay: 12,
      birthMonth: 4,
      relationship: 'Close Friend',
    });

    const unknownJob = await ReminderJob.create({
      userId: user.id,
      birthdayId: bday._id,
      occurrenceYear: 2027,
      daysBefore: 0,
      channel: 'email',
      localDate: '2027-04-12',
      birthdayDateStr: '12 April',
      scheduledAt: new Date(),
      nextAttemptAt: new Date(),
      status: 'unknown_outcome',
      idempotencyKey: `${user.id}:${bday._id}:2027:0:email:owner_reminder`,
    });
    await agent.post(`/api/reminders/${unknownJob._id}/retry`).expect(409);

    const waFailedJob = await ReminderJob.create({
      userId: user.id,
      birthdayId: bday._id,
      occurrenceYear: 2027,
      daysBefore: 1,
      channel: 'whatsapp',
      localDate: '2027-04-11',
      birthdayDateStr: '12 April',
      scheduledAt: new Date(),
      nextAttemptAt: new Date(),
      status: 'failed',
      idempotencyKey: `${user.id}:${bday._id}:2027:1:whatsapp:owner_reminder`,
    });
    const waRetry = await agent.post(`/api/reminders/${waFailedJob._id}/retry`);
    expect(waRetry.status).toBe(503);
    expect(waRetry.body.code).toBe('CHANNEL_NOT_CONFIGURED');
  });

  it('protects /api/internal/run-reminders with x-cron-secret and enforces requireDb 503 when disconnected', async () => {
    await request(app).post('/api/internal/run-reminders').expect(401);
    await request(app).post('/api/internal/run-reminders').set('x-cron-secret', 'wrong').expect(401);
    const okCron = await request(app).post('/api/internal/run-reminders').set('x-cron-secret', 'test-cron-secret-key');
    expect(okCron.status).toBe(202);
    expect(okCron.body.accepted).toBe(true);

    delete process.env.CRON_SECRET;
    await request(app).post('/api/internal/run-reminders').expect(503);
    process.env.CRON_SECRET = 'test-cron-secret-key';

    // Temporarily verify requireDb returns 503 while /api/health remains 200
    const spy = vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(0);
    try {
      await request(app).get('/api/health').expect(200);
      const dbDown = await request(app).get('/api/birthdays');
      expect(dbDown.status).toBe(503);
      expect(dbDown.body.code).toBe('DB_UNAVAILABLE');
    } finally {
      spy.mockRestore();
    }
  });
});
