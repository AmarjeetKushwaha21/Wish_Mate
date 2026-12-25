const REDACTED_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'whatsapp_access_token',
  'authorization',
  'cookie',
  'secret',
  'appsecret',
  'cronsecret',
  'verifytoken',
  'gmail_app_password',
  'gmailapppassword',
  'jwt_secret',
  'jwtsecret',
  'phone',
  'phonee164',
  'to',
]);

export function maskPhone(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (cleaned.length <= 4) return '****';
  return `${cleaned.slice(0, Math.min(3, cleaned.length - 4))}****${cleaned.slice(-4)}`;
}

export function redactValue(value, key = '') {
  const lowerKey = String(key).toLowerCase();
  if (REDACTED_KEYS.has(lowerKey)) {
    if (lowerKey.includes('phone') || lowerKey === 'to') {
      return typeof value === 'string' ? maskPhone(value) : '[REDACTED]';
    }
    return '[REDACTED]';
  }

  if (typeof value === 'string') {
    return value
      .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
      .replace(/(EAA[A-Za-z0-9]{12,})/g, '[REDACTED_TOKEN]');
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item));
  }

  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = redactValue(v, k);
    }
    return out;
  }

  return value;
}

function writeLog(level, message, meta) {
  if (process.env.NODE_ENV === 'test' && level !== 'error') {
    return;
  }
  const timestamp = new Date().toISOString();
  const safeMsg = redactValue(String(message));
  const safeMeta = meta ? redactValue(meta) : undefined;
  const line = safeMeta ? `[${timestamp}] [${level.toUpperCase()}] ${safeMsg} ${JSON.stringify(safeMeta)}` : `[${timestamp}] [${level.toUpperCase()}] ${safeMsg}`;
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (msg, meta) => writeLog('info', msg, meta),
  warn: (msg, meta) => writeLog('warn', msg, meta),
  error: (msg, meta) => writeLog('error', msg, meta),
};
