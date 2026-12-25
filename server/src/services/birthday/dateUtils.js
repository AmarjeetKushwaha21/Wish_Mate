import { DateTime } from 'luxon';

const MONTH_DAYS = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function isValidTimezone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  return DateTime.now().setZone(tz).isValid;
}

export function safeZone(tz) {
  return isValidTimezone(tz) ? tz : 'Asia/Kolkata';
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Validates calendar day/month (and optional birth year).
 * Allows 29 February even when birthYear is omitted; if birthYear is provided, enforces leap year.
 */
export function isValidBirthdayDate(day, month, year = null) {
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(day) || day < 1 || day > MONTH_DAYS[month]) return false;
  if (year !== null && year !== undefined) {
    if (!Number.isInteger(year) || year < 1900 || year > new Date().getUTCFullYear() + 1) {
      return false;
    }
    if (month === 2 && day === 29 && !isLeapYear(year)) {
      return false;
    }
  }
  return true;
}

export function formatBirthdayDisplay(day, month) {
  return `${day} ${MONTH_NAMES[month] || ''}`.trim();
}

/**
 * Returns the Luxon DateTime (start of local day) for a birthday in a given calendar year.
 * Handles 29 Feb according to user preference ('feb28' or 'mar01').
 */
export function getBirthdayDateInYear(birthDay, birthMonth, year, timezone = 'Asia/Kolkata', leapDayPreference = 'feb28') {
  const zone = safeZone(timezone);
  let month = birthMonth;
  let day = birthDay;

  if (birthMonth === 2 && birthDay === 29 && !isLeapYear(year)) {
    if (leapDayPreference === 'mar01') {
      month = 3;
      day = 1;
    } else {
      month = 2;
      day = 28;
    }
  }

  return DateTime.fromObject({ year, month, day, hour: 0, minute: 0, second: 0, millisecond: 0 }, { zone });
}

/**
 * Calculates next occurrence date, daysUntil (0 = today), occurrenceYear, and turningAge (nullable).
 */
export function getNextBirthdayInfo(birthday, { timezone = 'Asia/Kolkata', leapDayPreference = 'feb28', now = new Date() } = {}) {
  const zone = safeZone(timezone);
  const localToday = DateTime.fromJSDate(now, { zone }).startOf('day');

  let occurrenceYear = localToday.year;
  let occ = getBirthdayDateInYear(birthday.birthDay, birthday.birthMonth, occurrenceYear, zone, leapDayPreference);

  if (occ < localToday) {
    occurrenceYear += 1;
    occ = getBirthdayDateInYear(birthday.birthDay, birthday.birthMonth, occurrenceYear, zone, leapDayPreference);
  }

  const daysUntil = Math.round(occ.diff(localToday, 'days').days);
  const prevOccYear = occurrenceYear - 1;
  const prevOcc = getBirthdayDateInYear(birthday.birthDay, birthday.birthMonth, prevOccYear, zone, leapDayPreference);
  const daysSinceLast = Math.round(localToday.diff(prevOcc, 'days').days);

  const turningAge =
    birthday.birthYear && Number.isInteger(birthday.birthYear)
      ? occurrenceYear - birthday.birthYear
      : null;

  return {
    nextDate: occ.toISODate(),
    occurrenceYear,
    daysUntil,
    daysSinceLast,
    turningAge: turningAge !== null && turningAge >= 0 ? turningAge : null,
    displayDate: formatBirthdayDisplay(birthday.birthDay, birthday.birthMonth),
    observedDateLabel:
      birthday.birthMonth === 2 && birthday.birthDay === 29 && !isLeapYear(occurrenceYear)
        ? formatBirthdayDisplay(occ.day, occ.month)
        : null,
  };
}

/**
 * Parses HH:mm into { hour, minute }.
 */
export function parseTimeHHMM(timeStr, fallback = '09:00') {
  const match = String(timeStr || fallback).match(/^(\d{2}):(\d{2})$/);
  if (!match) return { hour: 9, minute: 0 };
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return { hour: 9, minute: 0 };
  return { hour, minute };
}

/**
 * Adjusts a local DateTime forward if it falls inside user quiet hours.
 * Quiet hours support both same-day (e.g. 13:00-15:00) and overnight (e.g. 22:00-07:00).
 */
export function applyQuietHours(localDateTime, quietHours) {
  if (!quietHours?.enabled) return localDateTime;

  const start = parseTimeHHMM(quietHours.start, '22:00');
  const end = parseTimeHHMM(quietHours.end, '07:00');
  const minutes = localDateTime.hour * 60 + localDateTime.minute;
  const startMin = start.hour * 60 + start.minute;
  const endMin = end.hour * 60 + end.minute;

  if (startMin === endMin) return localDateTime;

  if (startMin < endMin) {
    // Daytime quiet window
    if (minutes >= startMin && minutes < endMin) {
      return localDateTime.set({ hour: end.hour, minute: end.minute, second: 0, millisecond: 0 });
    }
    return localDateTime;
  }

  // Overnight quiet window (e.g., 22:00 -> 07:00)
  if (minutes >= startMin) {
    return localDateTime.plus({ days: 1 }).set({ hour: end.hour, minute: end.minute, second: 0, millisecond: 0 });
  }
  if (minutes < endMin) {
    return localDateTime.set({ hour: end.hour, minute: end.minute, second: 0, millisecond: 0 });
  }
  return localDateTime;
}

/**
 * Computes the scheduled reminder DateTime (UTC Date + local YYYY-MM-DD) for a specific occurrenceYear & daysBefore.
 * Properly handles year boundaries (e.g., Jan 2 birthday minus 5 days -> Dec 28 previous year).
 */
export function computeReminderSchedule({
  birthDay,
  birthMonth,
  occurrenceYear,
  daysBefore,
  time = '09:00',
  timezone = 'Asia/Kolkata',
  leapDayPreference = 'feb28',
  quietHours = null,
}) {
  const zone = safeZone(timezone);
  const birthdayLocal = getBirthdayDateInYear(birthDay, birthMonth, occurrenceYear, zone, leapDayPreference);
  const { hour, minute } = parseTimeHHMM(time);

  let reminderLocal = birthdayLocal.minus({ days: daysBefore }).set({ hour, minute, second: 0, millisecond: 0 });
  reminderLocal = applyQuietHours(reminderLocal, quietHours);

  return {
    localDate: reminderLocal.toISODate(),
    localDateTime: reminderLocal,
    scheduledAtUtc: reminderLocal.toUTC().toJSDate(),
    birthdayDateStr: formatBirthdayDisplay(birthDay, birthMonth),
  };
}
