import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';
import { User } from '../src/models/User.js';
import { AuthToken } from '../src/models/AuthToken.js';
import { sha256Hex } from '../src/utils/crypto.js';

const app = createApp();

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

async function registerAgent(email, fullName = 'Test User', password = 'StrongPassword123!') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    fullName,
    email,
    password,
    confirmPassword: password,
    acceptTerms: true,
  });
  return { agent, res };
}

describe('Auth, security cookies & user isolation', () => {
  it('registers, sets httpOnly session cookie, fetches /me, logs out, and logs in', async () => {
    const { agent, res } = await registerAgent('aarav@example.com', 'Aarav Sharma');
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('aarav@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();

    const setCookie = res.headers['set-cookie']?.join(';') || '';
    expect(setCookie.toLowerCase()).toContain('httponly');
    expect(setCookie.toLowerCase()).toContain('samesite=lax');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.fullName).toBe('Aarav Sharma');

    await agent.post('/api/auth/logout').expect(200);
    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);

    const loginRes = await agent.post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'StrongPassword123!',
      rememberMe: true,
    });
    expect(loginRes.status).toBe(200);
  });

  it('uses neutral messages on forgot-password and single-use reset token', async () => {
    await registerAgent('resetme@example.com', 'Reset User');

    const nonExistent = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    const existent = await request(app).post('/api/auth/forgot-password').send({ email: 'resetme@example.com' });
    expect(nonExistent.status).toBe(200);
    expect(existent.status).toBe(200);
    expect(nonExistent.body.message).toBe(existent.body.message);

    // Seed a deterministic single-use token
    const user = await User.findOne({ email: 'resetme@example.com' });
    const raw = 'single-use-reset-token-123456';
    await AuthToken.create({
      userId: user._id,
      tokenHash: sha256Hex(raw),
      type: 'reset_password',
      expiresAt: new Date(Date.now() + 3600_000),
    });

    const firstUse = await request(app).post('/api/auth/reset-password').send({
      token: raw,
      password: 'NewPassword456!',
    });
    expect(firstUse.status).toBe(200);

    const secondUse = await request(app).post('/api/auth/reset-password').send({
      token: raw,
      password: 'AnotherPassword789!',
    });
    expect(secondUse.status).toBe(400);
  });

  it('strictly isolates birthdays and WhatsApp settings between users (returns 404)', async () => {
    const alice = await registerAgent('alice@example.com', 'Alice');
    const bob = await registerAgent('bob@example.com', 'Bob');

    // Alice saves her personal WhatsApp number
    await alice.agent.patch('/api/notifications/whatsapp/settings').send({
      enabled: true,
      countryCode: '+91',
      phone: '9876543210',
      consentGranted: true,
    }).expect(200);

    // Alice adds a birthday
    const createRes = await alice.agent.post('/api/birthdays').send({
      name: 'Alice Father',
      birthDay: 15,
      birthMonth: 1,
      birthYear: 1968,
      relationship: 'Parents',
    });
    expect(createRes.status).toBe(201);
    const aliceBirthdayId = createRes.body.birthday._id;

    // Bob cannot view, edit, or delete Alice's birthday
    await bob.agent.get(`/api/birthdays/${aliceBirthdayId}`).expect(404);
    await bob.agent.patch(`/api/birthdays/${aliceBirthdayId}`).send({ name: 'Hacked' }).expect(404);
    await bob.agent.delete(`/api/birthdays/${aliceBirthdayId}`).expect(404);

    // Bob's WhatsApp status never leaks Alice's phone
    const bobWa = await bob.agent.get('/api/notifications/whatsapp/status').expect(200);
    expect(bobWa.body.settings.phoneE164).toBe('');
    expect(bobWa.body.settings.enabled).toBe(false);

    // Bob's birthday list is empty
    const bobList = await bob.agent.get('/api/birthdays').expect(200);
    expect(bobList.body.items).toHaveLength(0);
  });
});
