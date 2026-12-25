/**
 * Normalize and validate phone numbers to E.164 format (+[country][number]).
 * Defaults to +91 if a 10-digit local Indian number is entered without country code.
 */
export function normalizeE164(input, defaultCountryCode = '+91') {
  if (!input || typeof input !== 'string') return null;
  let cleaned = input.trim().replace(/[\s\-()]/g, '');
  if (!cleaned) return null;

  if (cleaned.startsWith('00')) {
    cleaned = `+${cleaned.slice(2)}`;
  } else if (!cleaned.startsWith('+')) {
    const digitsOnly = cleaned.replace(/\D/g, '');
    const ccDigits = String(defaultCountryCode || '+91').replace(/\D/g, '') || '91';
    if (ccDigits === '91' && digitsOnly.length === 10) {
      cleaned = `+91${digitsOnly}`;
    } else if (digitsOnly.length >= 10 && digitsOnly.length <= 15) {
      cleaned = `+${ccDigits}${digitsOnly.replace(/^0+/, '')}`;
    } else {
      return null;
    }
  }

  return /^\+[1-9]\d{6,14}$/.test(cleaned) ? cleaned : null;
}

export function isValidE164(value) {
  return typeof value === 'string' && /^\+[1-9]\d{6,14}$/.test(value);
}

/**
 * Strip leading + for Meta WhatsApp Cloud API `to` field.
 */
export function toMetaRecipient(e164) {
  if (!isValidE164(e164)) return null;
  return e164.slice(1);
}
