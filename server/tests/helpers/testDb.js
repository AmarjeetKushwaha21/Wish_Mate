import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer = null;

export async function startTestDb() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';
  process.env.CRON_SECRET = 'test-cron-secret-key';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.EMAIL_PROVIDER = 'console';
  process.env.GMAIL_USER = '';
  process.env.GMAIL_APP_PASSWORD = '';
  process.env.WHATSAPP_ENABLED = 'false';
  process.env.WHATSAPP_ACCESS_TOKEN = '';
  process.env.WHATSAPP_PHONE_NUMBER_ID = '';
  process.env.WHATSAPP_VERIFY_TOKEN = '';
  process.env.WHATSAPP_APP_SECRET = '';

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}

export async function clearTestDb() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function stopTestDb() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}
