import * as emailChannel from './channels/email/service.js';
import * as whatsappChannel from './channels/whatsapp/service.js';

const channelMap = new Map([
  ['email', emailChannel],
  ['whatsapp', whatsappChannel],
]);

export function getChannel(name) {
  return channelMap.get(String(name || '').toLowerCase()) || null;
}

export function listChannelNames() {
  return Array.from(channelMap.keys());
}

export function getAllChannelStatuses() {
  const result = {};
  for (const [name, mod] of channelMap.entries()) {
    try {
      result[name] = mod.getStatus();
    } catch {
      result[name] = {
        channel: name,
        state: 'error',
        configured: false,
        message: 'Unable to read channel status.',
      };
    }
  }
  return result;
}
