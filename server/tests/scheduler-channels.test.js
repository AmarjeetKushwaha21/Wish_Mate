import crypto from 'node:crypto';
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { DateTime } from 'luxon';
import { createApp } from '../src/app.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';
import { User } from '../src/models/User.js';
import { Birthday } from '../src/models/Birthday.js';
import { ReminderJob } from '../src/models/ReminderJob.js';
import { NotificationLog } from '../src/models/NotificationLog.js';
import {
  generateDueJobs,
  processDueJobs,
  claimNextDueJob,
} from '../src/services/reminder/schedulerService.js';
import { setEmailTransportForTest } from '../src/services/notification/channels/email/service.js';
import { setWhatsAppSenderForTest } from '../src/services/notification/channels/whatsapp/service.js';
import { sendTemplateMessage } from '../src/services/notification/channels/whatsapp/client.js';

const app = createApp();

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);
afterEach(() => {
  setEmailTransportForTest(null);
  setWhatsAppSenderForTest(null);
  process.env.EMAIL_PROVIDER = 'console';
  process.env.GMAIL_USER = '';
  process.env.GMAIL_APP_PASSWORD = '';
  process.env.WHATSAPP_ENABLED = 'false';
  process.env.WHATSAPP_ACCESS_TOKEN = '';
  process.env.WHATSAPP_PHONE_NUMBER_ID = '';
  process.env.WHATSAPP_VERIFY_TOKEN = '';
  process.env.WHATSAPP_APP_SECRET = '';
});

function enableMockWhatsAppEnv() {
  process.env.WHATSAPP_ENABLED = 'true';
  process.env.WHATSAPP_ENV = 'test';
  process.env.WHATSAPP_ACCESS_TOKEN = 'mock-token-never-real';
  process.env.WHATSAPP_PHONE_NUMBER_ID = '123456789';
  process.env.WHATSAPP_API_VERSION = 'v21.0';
  process.env.WHATSAPP_VERIFY_TOKEN = 'mock-verify-secret';
  process.env.WHATSAPP_APP_SECRET = 'mock-app-secret';
  process.env.WHATSAPP_REMINDER_TEMPLATE = 'wishmate_reminder';
  process.env.WHATSAPP_TEMPLATE_LANG = 'en';
}

function enableMockEmailEnv() {
  process.env.EMAIL_PROVIDER = 'gmail';
  process.env.GMAIL_USER = 'sender@example.com';
  process.env.GMAIL_APP_PASSWORD = 'abcd efgh ijkl mnop';
  process.env.GMAIL_DAILY_LIMIT = '450';
}

function signMetaBody(rawJson, secret) {
  return `sha256=${crypto.createHmac('sha256', secret).update(rawJson).digest('hex')}`;
}

async function registerAgent(email = 'owner@example.com') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    fullName: 'Amarjeet Kumar',
    email,
    password: 'StrongPassword123!',
    confirmPassword: 'StrongPassword123!',
    acceptTerms: true,
  });
  return { agent, user: res.body.user };
}

describe('WhatsApp Cloud API, Email isolation, scheduler & webhooks', () => {
  it('handles missing WhatsApp & Email credentials gracefully without crashing', async () => {
    const { agent } = await registerAgent();

    const waStatus = await agent.get('/api/notifications/whatsapp/status').expect(200);
    expect(waStatus.body.channel.state).toBe('not_configured');
    expect(waStatus.body.channel.configured).toBe(false);

    const emailStatus = await agent.get('/api/notifications/email/status').expect(200);
    expect(emailStatus.body.channel.state).toBe('simulated');

    // Test endpoint returns clear 503 when unconfigured
    const waTest = await agent.post('/api/notifications/whatsapp/test');
    expect(waTest.status).toBe(503);
    expect(waTest.body.code).toBe('CHANNEL_NOT_CONFIGURED');

    // Never auto-enables WhatsApp without explicit consent
    const noConsent = await agent.patch('/api/notifications/whatsapp/settings').send({
      enabled: true,
      countryCode: '+91',
      phone: '9876543210',
      consentGranted: false,
    });
    expect(noConsent.status).toBe(400);
    expect(noConsent.body.code).toBe('CONSENT_REQUIRED');

    // Validates phone format
    const badPhone = await agent.patch('/api/notifications/whatsapp/settings').send({
      enabled: true,
      countryCode: '+91',
      phone: '123',
      consentGranted: true,
    });
    expect(badPhone.status).toBe(400);
    expect(badPhone.body.code).toBe('INVALID_PHONE');
  });

  it('sends personal WhatsApp reminder strictly to the account owner (NOT birthday contact) and prevents duplicates', async () => {
    enableMockWhatsAppEnv();
    const sentCalls = [];
    setWhatsAppSenderForTest(async (args) => {
      sentCalls.push(args);
      return {
        ok: true,
        simulated: false,
        httpStatus: 200,
        outcome: 'sent',
        providerMessageId: 'wamid.test_001',
      };
    });

    const { agent, user } = await registerAgent();

    await agent.patch('/api/notifications/whatsapp/settings').send({
      enabled: true,
      countryCode: '+91',
      phone: '9111111111', // Owner's personal WhatsApp
      consentGranted: true,
    }).expect(200);

    const nowLocal = DateTime.fromISO('2027-01-19T09:05:00', { zone: 'Asia/Kolkata' });
    await Birthday.create({
      userId: user.id,
      name: 'Rahul',
      birthDay: 20,
      birthMonth: 1,
      relationship: 'Best Friend',
      phoneE164: '+919999999999', // Contact's phone — MUST NEVER receive automated reminder!
      remindersEnabled: true,
      reminders: [{ daysBefore: 1, channel: 'whatsapp', time: '09:00', enabled: true }],
    });

    // Running job generation twice must create only 1 job (idempotencyKey)
    const gen1 = await generateDueJobs({ now: nowLocal.toJSDate() });
    const gen2 = await generateDueJobs({ now: nowLocal.toJSDate() });
    expect(gen1.created).toBe(1);
    expect(gen2.created).toBe(0);

    // Concurrent atomic claim: only one worker wins the job
    const [claimA, claimB] = await Promise.all([
      claimNextDueJob({ now: nowLocal.toJSDate(), workerId: 'w1' }),
      claimNextDueJob({ now: nowLocal.toJSDate(), workerId: 'w2' }),
    ]);
    expect([claimA, claimB].filter(Boolean)).toHaveLength(1);

    // Release lock for full cycle test
    await ReminderJob.updateMany({}, { $set: { status: 'pending', lockedAt: null, attemptCount: 0 } });
    const proc = await processDueJobs({ now: nowLocal.toJSDate() });
    expect(proc.sent).toBe(1);
    expect(sentCalls).toHaveLength(1);
    expect(sentCalls[0].toE164).toBe('+919111111111'); // Owner phone, NOT +919999999999!
    expect(sentCalls[0].templateName).toBe('wishmate_reminder');
    expect(sentCalls[0].bodyParameters[0]).toBe('Amarjeet');
    expect(sentCalls[0].bodyParameters[1]).toContain('Rahul');
    expect(sentCalls[0].bodyParameters[2]).toContain('Tomorrow');

    // Second run sends nothing
    const procAgain = await processDueJobs({ now: nowLocal.toJSDate() });
    expect(procAgain.processed).toBe(0);
    expect(sentCalls).toHaveLength(1);
  });

  it('classifies Cloud API rate limits, auth failures, and timeouts (unknown_outcome not retried)', async () => {
    enableMockWhatsAppEnv();

    // 429 Rate limit -> retryable
    const rateRes = await sendTemplateMessage({
      toE164: '+919111111111',
      bodyParameters: ['A', 'B', 'C'],
      fetchImpl: async () => ({
        ok: false,
        status: 429,
        headers: { get: () => '120' },
        json: async () => ({ error: { code: 130429 } }),
      }),
    });
    expect(rateRes.ok).toBe(false);
    expect(rateRes.retryable).toBe(true);
    expect(rateRes.retryAfterMs).toBe(120_000);

    // 401 Auth failure -> non-retryable failed
    const authRes = await sendTemplateMessage({
      toE164: '+919111111111',
      bodyParameters: ['A', 'B', 'C'],
      fetchImpl: async () => ({
        ok: false,
        status: 401,
        headers: { get: () => null },
        json: async () => ({ error: { code: 190 } }),
      }),
    });
    expect(authRes.ok).toBe(false);
    expect(authRes.retryable).toBe(false);
    expect(authRes.outcome).toBe('failed');

    // Network abort/timeout -> unknown_outcome, NEVER retryable
    const timeoutRes = await sendTemplateMessage({
      toE164: '+919111111111',
      bodyParameters: ['A', 'B', 'C'],
      fetchImpl: async () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        throw err;
      },
    });
    expect(timeoutRes.ok).toBe(false);
    expect(timeoutRes.outcome).toBe('unknown_outcome');
    expect(timeoutRes.retryable).toBe(false);
  });

  it('verifies Meta webhooks, updates delivery status, and revokes consent on STOP reply', async () => {
    enableMockWhatsAppEnv();
    const { agent, user } = await registerAgent();

    await agent.patch('/api/notifications/whatsapp/settings').send({
      enabled: true,
      countryCode: '+91',
      phone: '9876543210',
      consentGranted: true,
    }).expect(200);

    // GET verification handshake
    const badVerify = await request(app).get('/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345');
    expect(badVerify.status).toBe(403);

    const okVerify = await request(app).get('/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=mock-verify-secret&hub.challenge=98765');
    expect(okVerify.status).toBe(200);
    expect(okVerify.text).toBe('98765');

    // Seed a sent WhatsApp job & log
    const bday = await Birthday.create({
      userId: user.id,
      name: 'Father',
      birthDay: 15,
      birthMonth: 1,
      relationship: 'Parents',
    });
    const job = await ReminderJob.create({
      userId: user.id,
      birthdayId: bday._id,
      occurrenceYear: 2027,
      daysBefore: 1,
      channel: 'whatsapp',
      localDate: '2027-01-14',
      birthdayDateStr: '15 January',
      scheduledAt: new Date(),
      nextAttemptAt: new Date(),
      status: 'sent',
      providerMessageId: 'wamid.delivery_99',
      idempotencyKey: `${user.id}:${bday._id}:2027:1:whatsapp:owner_reminder`,
    });
    const pendingJob = await ReminderJob.create({
      userId: user.id,
      birthdayId: bday._id,
      occurrenceYear: 2027,
      daysBefore: 0,
      channel: 'whatsapp',
      localDate: '2027-01-15',
      birthdayDateStr: '15 January',
      scheduledAt: new Date(Date.now() + 86400_000),
      nextAttemptAt: new Date(Date.now() + 86400_000),
      status: 'pending',
      idempotencyKey: `${user.id}:${bday._id}:2027:0:whatsapp:owner_reminder`,
    });
    await NotificationLog.create({
      userId: user.id,
      birthdayId: bday._id,
      birthdayName: 'Father',
      jobId: job._id,
      channel: 'whatsapp',
      status: 'sent',
      providerMessageId: 'wamid.delivery_99',
    });

    // Reject missing/bad signature
    await request(app).post('/api/webhooks/whatsapp').send({ object: 'whatsapp_business_account' }).expect(401);

    // Valid delivered status + STOP reply payload
    const payload = {
      object: 'whatsapp_business_account',
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [
                  { id: 'wamid.delivery_99', status: 'delivered', timestamp: '1767225600' },
                ],
                messages: [
                  { from: '919876543210', text: { body: 'STOP' } },
                ],
              },
            },
          ],
        },
      ],
    };
    const raw = JSON.stringify(payload);
    const sig = signMetaBody(raw, process.env.WHATSAPP_APP_SECRET);

    const hookRes = await request(app)
      .post('/api/webhooks/whatsapp')
      .set('Content-Type', 'application/json')
      .set('X-Hub-Signature-256', sig)
      .send(raw)
      .expect(200);

    expect(hookRes.body.statusUpdates).toBe(1);
    expect(hookRes.body.stopRevocations).toBe(1);

    const updatedLog = await NotificationLog.findOne({ providerMessageId: 'wamid.delivery_99' });
    expect(updatedLog.status).toBe('delivered');
    const updatedJob = await ReminderJob.findById(job._id);
    expect(updatedJob.status).toBe('delivered');

    const updatedPending = await ReminderJob.findById(pendingJob._id);
    expect(updatedPending.status).toBe('cancelled');

    const updatedUser = await User.findById(user.id);
    expect(updatedUser.whatsappSettings.enabled).toBe(false);
    expect(updatedUser.whatsappSettings.consent.granted).toBe(false);
    expect(updatedUser.whatsappSettings.consent.source).toBe('webhook_stop');
  });

  it('isolates failures: Email works when WhatsApp fails, and WhatsApp works when Email fails', async () => {
    enableMockEmailEnv();
    enableMockWhatsAppEnv();

    const { agent, user } = await registerAgent('iso@example.com');
    await User.updateOne({ _id: user.id }, { $set: { emailVerified: true } });
    await agent.patch('/api/notifications/whatsapp/settings').send({
      enabled: true,
      countryCode: '+91',
      phone: '9876543210',
      consentGranted: true,
    }).expect(200);

    const nowLocal = DateTime.fromISO('2027-02-10T09:05:00', { zone: 'Asia/Kolkata' });
    await Birthday.create({
      userId: user.id,
      name: 'Priya',
      birthDay: 10,
      birthMonth: 2,
      relationship: 'Close Friend',
      remindersEnabled: true,
      reminders: [
        { daysBefore: 0, channel: 'email', time: '09:00', enabled: true },
        { daysBefore: 0, channel: 'whatsapp', time: '09:00', enabled: true },
      ],
    });

    // Case 1: WhatsApp fails, Email succeeds
    setWhatsAppSenderForTest(async () => ({
      ok: false,
      outcome: 'failed',
      retryable: false,
      safeError: 'Mock WA failure',
    }));
    setEmailTransportForTest({
      sendMail: async () => ({ messageId: 'gmail-ok-1' }),
    });

    await generateDueJobs({ now: nowLocal.toJSDate() });
    await processDueJobs({ now: nowLocal.toJSDate() });

    const emailJob1 = await ReminderJob.findOne({ userId: user.id, channel: 'email' });
    const waJob1 = await ReminderJob.findOne({ userId: user.id, channel: 'whatsapp' });
    expect(emailJob1.status).toBe('sent');
    expect(waJob1.status).toBe('failed');

    // Case 2: Reset & reverse — Email fails, WhatsApp succeeds
    await ReminderJob.deleteMany({});
    setEmailTransportForTest({
      sendMail: async () => {
        const err = new Error('auth failed');
        err.responseCode = 535;
        throw err;
      },
    });
    setWhatsAppSenderForTest(async () => ({
      ok: true,
      outcome: 'sent',
      httpStatus: 200,
      providerMessageId: 'wamid.ok_reverse',
    }));

    await generateDueJobs({ now: nowLocal.toJSDate() });
    await processDueJobs({ now: nowLocal.toJSDate() });

    const emailJob2 = await ReminderJob.findOne({ userId: user.id, channel: 'email' });
    const waJob2 = await ReminderJob.findOne({ userId: user.id, channel: 'whatsapp' });
    expect(emailJob2.status).toBe('failed');
    expect(waJob2.status).toBe('sent');
  });
});
