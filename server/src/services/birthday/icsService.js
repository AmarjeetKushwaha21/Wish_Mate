function escapeIcsText(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Exports owner's birthdays as a valid RFC 5545 recurring yearly ICS calendar.
 */
export function exportBirthdaysToIcs(birthdays, referenceYear = new Date().getUTCFullYear()) {
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WishMate//Birthday Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:WishMate Birthdays',
  ];

  for (const b of birthdays) {
    const startYear = b.birthYear && b.birthYear >= 1900 && b.birthYear <= referenceYear ? b.birthYear : referenceYear;
    const isLeap = b.birthMonth === 2 && b.birthDay === 29;
    const dtStartYear = isLeap ? startYear - (startYear % 4) : startYear;
    const dtStart = `${dtStartYear}${pad2(b.birthMonth)}${pad2(b.birthDay)}`;

    // Compute next day for exclusive all-day DTEND
    const endDateObj = new Date(Date.UTC(dtStartYear, b.birthMonth - 1, b.birthDay + 1));
    const dtEnd = `${endDateObj.getUTCFullYear()}${pad2(endDateObj.getUTCMonth() + 1)}${pad2(endDateObj.getUTCDate())}`;

    const summary = escapeIcsText(`${b.name}'s Birthday (${b.relationship || 'Other'})`);
    const descriptionParts = [`Relationship: ${b.relationship || 'Other'}`];
    if (b.birthYear) descriptionParts.push(`Birth Year: ${b.birthYear}`);
    if (b.giftIdeas) descriptionParts.push(`Gift Ideas: ${b.giftIdeas}`);
    if (b.notes) descriptionParts.push(`Notes: ${b.notes}`);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:wishmate-${b._id}@wishmate.local`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
    lines.push('RRULE:FREQ=YEARLY');
    lines.push(`SUMMARY:${summary}`);
    lines.push(`DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
