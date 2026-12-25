import mongoose from 'mongoose';
import { CHANNELS } from '../utils/constants.js';

const statusEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const notificationLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    birthdayId: { type: mongoose.Schema.Types.ObjectId, ref: 'Birthday', default: null },
    birthdayName: { type: String, default: '' },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReminderJob', default: null },
    channel: { type: String, enum: CHANNELS, required: true },
    type: { type: String, enum: ['owner_reminder', 'test', 'auth'], default: 'owner_reminder' },
    recipientMasked: { type: String, default: '' },
    scheduledAt: { type: Date, default: null },
    attemptedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'read', 'failed', 'skipped', 'deferred', 'unknown_outcome'],
      required: true,
    },
    simulated: { type: Boolean, default: false },
    providerMessageId: { type: String, default: null },
    httpStatus: { type: Number, default: null },
    safeError: { type: String, default: null },
    statusHistory: { type: [statusEventSchema], default: [] },
  },
  { timestamps: true }
);

notificationLogSchema.index({ userId: 1, createdAt: -1 });
notificationLogSchema.index({ userId: 1, channel: 1, status: 1 });
notificationLogSchema.index({ providerMessageId: 1 }, { sparse: true });

export const NotificationLog = mongoose.model('NotificationLog', notificationLogSchema);
