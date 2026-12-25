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
export const TEMPLATE_LANGUAGES = ['en', 'hi', 'hinglish'];
export const CHANNELS = ['email', 'whatsapp'];

export function buildDefaultReminders(relationship, time = '09:00', channel = 'email') {
  const daysList = DEFAULT_SCHEDULES[relationship] || [0];
  return daysList.map((daysBefore) => ({
    daysBefore,
    channel,
    time,
    enabled: true,
  }));
}
