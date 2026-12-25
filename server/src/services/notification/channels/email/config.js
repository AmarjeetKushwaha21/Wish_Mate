import { getEnv } from '../../../../config/env.js';

export function getEmailConfig() {
  const { email, clientUrl, isProd } = getEnv();
  const hasGmailCreds = Boolean(email.gmailUser && email.gmailAppPassword);
  const provider = email.provider === 'gmail' ? 'gmail' : 'console';

  return {
    provider,
    gmailUser: email.gmailUser,
    gmailAppPassword: email.gmailAppPassword,
    dailyLimit: email.dailyLimit || 450,
    hasGmailCreds,
    clientUrl,
    isProd,
    configured: provider === 'gmail' ? hasGmailCreds : true,
  };
}
