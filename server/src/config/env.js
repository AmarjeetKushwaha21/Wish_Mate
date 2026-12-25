import dotenv from 'dotenv';

dotenv.config();

function parseBoolean(value, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string') return fallback;
  return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
}

function parseIntSafe(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function cleanString(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export function getEnv() {
  const nodeEnv = cleanString(process.env.NODE_ENV, 'development');
  const isProd = nodeEnv === 'production';

  const clientUrlRaw = cleanString(process.env.CLIENT_URL, 'http://localhost:5173');
  const allowedOrigins = clientUrlRaw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return {
    nodeEnv,
    isProd,
    isTest: nodeEnv === 'test',
    port: parseIntSafe(process.env.PORT, 5000),
    clientUrl: allowedOrigins[0] || 'http://localhost:5173',
    allowedOrigins,
    mongoUri: cleanString(process.env.MONGODB_URI, ''),
    jwtSecret: cleanString(process.env.JWT_SECRET, ''),
    cronSecret: cleanString(process.env.CRON_SECRET, ''),
    email: {
      provider: cleanString(process.env.EMAIL_PROVIDER, 'console').toLowerCase(),
      gmailUser: cleanString(process.env.GMAIL_USER, ''),
      gmailAppPassword: cleanString(process.env.GMAIL_APP_PASSWORD, '').replace(/\s+/g, ''),
      dailyLimit: parseIntSafe(process.env.GMAIL_DAILY_LIMIT, 450),
    },
    whatsapp: {
      enabled: parseBoolean(process.env.WHATSAPP_ENABLED, false),
      environment: cleanString(process.env.WHATSAPP_ENV, 'test').toLowerCase() === 'production' ? 'production' : 'test',
      accessToken: cleanString(process.env.WHATSAPP_ACCESS_TOKEN, ''),
      phoneNumberId: cleanString(process.env.WHATSAPP_PHONE_NUMBER_ID, ''),
      businessAccountId: cleanString(process.env.WHATSAPP_BUSINESS_ACCOUNT_ID, ''),
      apiVersion: cleanString(process.env.WHATSAPP_API_VERSION, 'v21.0'),
      verifyToken: cleanString(process.env.WHATSAPP_VERIFY_TOKEN, ''),
      appSecret: cleanString(process.env.WHATSAPP_APP_SECRET, ''),
      reminderTemplate: cleanString(process.env.WHATSAPP_REMINDER_TEMPLATE, 'wishmate_reminder'),
      templateLang: cleanString(process.env.WHATSAPP_TEMPLATE_LANG, 'en'),
    },
  };
}

let cachedDevSecret = null;

/**
 * Returns JWT signing secret. Never falls back silently in production.
 */
export function getJwtSecret() {
  const { jwtSecret, isProd } = getEnv();
  if (jwtSecret) return jwtSecret;
  if (isProd) {
    throw new Error('JWT_SECRET must be set in production.');
  }
  if (!cachedDevSecret) {
    cachedDevSecret = 'wishmate-dev-only-insecure-secret-change-in-env';
  }
  return cachedDevSecret;
}
