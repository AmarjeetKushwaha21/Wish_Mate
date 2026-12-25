export const RELATIONSHIPS = [
  'Parents',
  'Siblings',
  'Best Friend',
  'Close Friend',
  'College Friend',
  'School Friend',
  'Relative',
  'Colleague',
  'Partner',
  'Other',
];

export const DEFAULT_SCHEDULES = {
  Parents: [7, 3, 1, 0],
  Siblings: [7, 3, 1, 0],
  Partner: [7, 3, 1, 0],
  'Best Friend': [5, 1, 0],
  'Close Friend': [3, 1, 0],
  Relative: [3, 1, 0],
  'College Friend': [1, 0],
  'School Friend': [1, 0],
  Colleague: [0],
  Other: [0],
};

export const TONES = ['Heartfelt', 'Funny', 'Simple', 'Respectful', 'Professional', 'Short'];
export const TEMPLATE_LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'hinglish', label: 'Hinglish' },
];

export const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+44', label: 'United Kingdom (+44)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+49', label: 'Germany (+49)' },
];

export const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Australia/Sydney',
  'UTC',
];

export const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export function buildWaMeUrl(phoneE164, message) {
  const digits = String(phoneE164 || '').replace(/\D/g, '');
  const encoded = encodeURIComponent(message || '');
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
