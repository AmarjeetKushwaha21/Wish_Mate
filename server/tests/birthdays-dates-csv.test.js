import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';
import {
  isValidBirthdayDate,
  getBirthdayDateInYear,
  computeReminderSchedule,
} from '../src/services/birthday/dateUtils.js';
import { sanitizeCsvCell } from '../src/utils/csvSanitize.js';
import { exportBirthdaysToIcs } from '../src/services/birthday/icsService.js';

const app = createApp();

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

async function makeUserAgent(email = 'dates@example.com') {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({
    fullName: 'Date Tester',
    email,
    password: 'StrongPassword123!',
    confirmPassword: 'StrongPassword123!',
    acceptTerms: true,
  });
  return agent;
}

describe('Date math, leap years, year boundaries, quiet hours & CSV/ICS', () => {
  it('handles 29 February with feb28 default and mar01 preference', () => {
    expect(isValidBirthdayDate(29, 2, null)).toBe(true);
    expect(isValidBirthdayDate(29, 2, 2000)).toBe(true);
    expect(isValidBirthdayDate(29, 2, 1999)).toBe(false);
    expect(isValidBirthdayDate(31, 4, null)).toBe(false);

    const feb28 = getBirthdayDateInYear(29, 2, 2025, 'Asia/Kolkata', 'feb28');
    expect(feb28.toISODate()).toBe('2025-02-28');

    const mar01 = getBirthdayDateInYear(29, 2, 2025, 'Asia/Kolkata', 'mar01');
    expect(mar01.toISODate()).toBe('2025-03-01');

    const leap = getBirthdayDateInYear(29, 2, 2024, 'Asia/Kolkata', 'feb28');
    expect(leap.toISODate()).toBe('2024-02-29');
  });

  it('handles year boundary reminders (Jan 2 minus 5 days -> Dec 28 previous year)', () => {
    const sched = computeReminderSchedule({
      birthDay: 2,
      birthMonth: 1,
      occurrenceYear: 2027,
      daysBefore: 5,
      time: '09:00',
      timezone: 'Asia/Kolkata',
    });
    expect(sched.localDate).toBe('2026-12-28');
    // 09:00 IST == 03:30 UTC
    expect(sched.scheduledAtUtc.toISOString()).toBe('2026-12-28T03:30:00.000Z');
  });

  it('respects overnight quiet hours by shifting reminders to quiet end', () => {
    const lateNight = computeReminderSchedule({
      birthDay: 20,
      birthMonth: 5,
      occurrenceYear: 2027,
      daysBefore: 0,
      time: '23:30',
      timezone: 'Asia/Kolkata',
      quietHours: { enabled: true, start: '22:00', end: '07:00' },
    });
    expect(lateNight.localDateTime.toFormat('yyyy-MM-dd HH:mm')).toBe('2027-05-21 07:00');
  });

  it('creates birthdays with missing birth year, validates invalid dates, and uses default schedules', async () => {
    const agent = await makeUserAgent();

    await agent.post('/api/birthdays').send({
      name: 'Invalid',
      birthDay: 30,
      birthMonth: 2,
      relationship: 'Other',
    }).expect(400);

    const res = await agent.post('/api/birthdays').send({
      name: 'Rahul',
      birthDay: 20,
      birthMonth: 1,
      relationship: 'Best Friend',
    }).expect(201);

    expect(res.body.birthday.birthYear).toBeNull();
    expect(res.body.birthday.turningAge).toBeNull();
    // Best Friend default schedule: 5, 1, 0
    expect(res.body.birthday.reminders.map((r) => r.daysBefore)).toEqual([5, 1, 0]);
  });

  it('previews CSV import, flags errors/duplicates, never overwrites, and sanitizes CSV export', async () => {
    const agent = await makeUserAgent('csv@example.com');
    await agent.post('/api/birthdays').send({
      name: 'Father',
      birthDay: 15,
      birthMonth: 1,
      relationship: 'Parents',
    }).expect(201);

    const csv = [
      'name,birthday_day,birthday_month,birth_year,relationship,phone,email',
      'Father,15,1,1968,Parents,+919876543210,',
      '=SUM(1+1),20,1,1998,Best Friend,,rahul@example.com',
      'BadDate,31,2,1995,Other,,',
    ].join('\n');

    const preview = await agent.post('/api/birthdays/import/preview').send({ csv }).expect(200);
    expect(preview.body.totalRows).toBe(3);
    expect(preview.body.errors).toHaveLength(1);
    expect(preview.body.warnings).toHaveLength(1);

    const imp = await agent.post('/api/birthdays/import').send({ csv, skipDuplicates: true }).expect(201);
    expect(imp.body.imported).toBe(1);
    expect(imp.body.skippedDuplicates).toBe(1);

    // Export CSV neutralizes formula injection
    const csvExport = await agent.get('/api/birthdays/export/csv').expect(200);
    expect(csvExport.text).toContain("'=SUM(1+1)");
    expect(sanitizeCsvCell('=1+1')).toBe("'=1+1");

    // Export ICS contains valid VCALENDAR and RRULE:FREQ=YEARLY
    const icsRes = await agent.get('/api/birthdays/export/ics').expect(200);
    expect(icsRes.text).toContain('BEGIN:VCALENDAR');
    expect(icsRes.text).toContain('RRULE:FREQ=YEARLY');
    const standalone = exportBirthdaysToIcs([{ _id: '1', name: 'Leap', birthDay: 29, birthMonth: 2, relationship: 'Other' }], 2026);
    expect(standalone).toContain('DTSTART;VALUE=DATE:20240229');
  });
});
