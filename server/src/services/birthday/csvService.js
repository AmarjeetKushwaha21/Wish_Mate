import { toCsvRow } from '../../utils/csvSanitize.js';
import { RELATIONSHIPS } from '../../utils/constants.js';
import { isValidBirthdayDate } from './dateUtils.js';
import { normalizeE164 } from '../../utils/phone.js';

export const CSV_MAX_ROWS = 500;
export const CSV_MAX_BYTES = 1024 * 1024; // 1 MB
export const CSV_COLUMNS = [
  'name',
  'birthday_day',
  'birthday_month',
  'birth_year',
  'relationship',
  'phone',
  'email',
];

/**
 * RFC 4180 compliant minimal CSV parser (handles quoted fields and escaped quotes).
 */
export function parseCsvText(csvText) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell !== ''));
}

export function previewCsvImport(csvText, existingBirthdays = [], defaultCountryCode = '+91') {
  if (typeof csvText !== 'string' || !csvText.trim()) {
    return { error: 'CSV content is empty.' };
  }
  if (Buffer.byteLength(csvText, 'utf8') > CSV_MAX_BYTES) {
    return { error: 'CSV file exceeds the 1 MB limit.' };
  }

  const rows = parseCsvText(csvText);
  if (rows.length < 2) {
    return { error: 'CSV must include a header row and at least one birthday row.' };
  }

  const header = rows[0].map((h) => h.toLowerCase().trim());
  const dataRows = rows.slice(1);

  if (dataRows.length > CSV_MAX_ROWS) {
    return { error: `CSV exceeds the maximum limit of ${CSV_MAX_ROWS} rows.` };
  }

  const idx = (name) => header.indexOf(name);
  if (idx('name') === -1 || idx('birthday_day') === -1 || idx('birthday_month') === -1) {
    return { error: 'CSV header must include name, birthday_day, and birthday_month columns.' };
  }

  const existingKeys = new Set(
    existingBirthdays.map((b) => `${b.name.toLowerCase().trim()}:${b.birthMonth}:${b.birthDay}`)
  );
  const seenInCsv = new Set();

  const valid = [];
  const errors = [];
  const warnings = [];

  dataRows.forEach((cols, i) => {
    const rowNumber = i + 2;
    const name = (cols[idx('name')] || '').trim();
    const day = Number.parseInt(cols[idx('birthday_day')], 10);
    const month = Number.parseInt(cols[idx('birthday_month')], 10);
    const yearRaw = idx('birth_year') !== -1 ? (cols[idx('birth_year')] || '').trim() : '';
    const birthYear = yearRaw ? Number.parseInt(yearRaw, 10) : null;
    const relRaw = idx('relationship') !== -1 ? (cols[idx('relationship')] || '').trim() : 'Other';
    const relationship = RELATIONSHIPS.find((r) => r.toLowerCase() === relRaw.toLowerCase()) || 'Other';
    const phoneRaw = idx('phone') !== -1 ? (cols[idx('phone')] || '').trim() : '';
    const emailRaw = idx('email') !== -1 ? (cols[idx('email')] || '').trim().toLowerCase() : '';

    const rowErrors = [];
    if (!name) rowErrors.push('Name is required.');
    if (!isValidBirthdayDate(day, month, birthYear)) {
      rowErrors.push('Invalid birthday date (check day, month, or leap year).');
    }

    let phoneE164 = null;
    if (phoneRaw) {
      phoneE164 = normalizeE164(phoneRaw, defaultCountryCode);
      if (!phoneE164) rowErrors.push('Invalid phone number.');
    }

    if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
      rowErrors.push('Invalid email address.');
    }

    if (rowErrors.length > 0) {
      errors.push({ rowNumber, name, messages: rowErrors });
      return;
    }

    const dupKey = `${name.toLowerCase()}:${month}:${day}`;
    const isDuplicate = existingKeys.has(dupKey) || seenInCsv.has(dupKey);
    if (isDuplicate) {
      warnings.push({
        rowNumber,
        name,
        message: 'Possible duplicate (same name and birthday date). Will not overwrite existing records.',
      });
    }
    seenInCsv.add(dupKey);

    valid.push({
      rowNumber,
      name,
      birthDay: day,
      birthMonth: month,
      birthYear,
      relationship,
      phoneE164,
      email: emailRaw || null,
      isDuplicate,
    });
  });

  return {
    totalRows: dataRows.length,
    valid,
    errors,
    warnings,
  };
}

export function exportBirthdaysToCsv(birthdays) {
  const lines = [toCsvRow(CSV_COLUMNS)];
  for (const b of birthdays) {
    lines.push(
      toCsvRow([
        b.name,
        b.birthDay,
        b.birthMonth,
        b.birthYear ?? '',
        b.relationship || 'Other',
        b.phoneE164 || '',
        b.email || '',
      ])
    );
  }
  return lines.join('\r\n');
}

export function buildSampleCsv() {
  return [
    toCsvRow(CSV_COLUMNS),
    toCsvRow(['Father', 15, 1, 1968, 'Parents', '+919876543210', '']),
    toCsvRow(['Rahul Sharma', 20, 1, 1998, 'Best Friend', '', 'rahul@example.com']),
    toCsvRow(['Priya Patel', 29, 2, '', 'Close Friend', '', '']),
  ].join('\r\n');
}
