import { getEnv } from '../../../../config/env.js';

export function getWhatsAppConfig() {
  const { whatsapp } = getEnv();
  const missing = [];

  if (!whatsapp.enabled) missing.push('WHATSAPP_ENABLED=true');
  if (!whatsapp.accessToken) missing.push('WHATSAPP_ACCESS_TOKEN');
  if (!whatsapp.phoneNumberId) missing.push('WHATSAPP_PHONE_NUMBER_ID');
  if (!whatsapp.apiVersion) missing.push('WHATSAPP_API_VERSION');

  const configured = missing.length === 0;
  const webhookConfigured = Boolean(whatsapp.verifyToken && whatsapp.appSecret);

  return {
    enabled: whatsapp.enabled,
    environment: whatsapp.environment, // 'test' | 'production'
    accessToken: whatsapp.accessToken,
    phoneNumberId: whatsapp.phoneNumberId,
    businessAccountId: whatsapp.businessAccountId,
    apiVersion: whatsapp.apiVersion || 'v21.0',
    verifyToken: whatsapp.verifyToken,
    appSecret: whatsapp.appSecret,
    reminderTemplate: whatsapp.reminderTemplate || 'wishmate_reminder',
    templateLang: whatsapp.templateLang || 'en',
    missing,
    configured,
    webhookConfigured,
  };
}
