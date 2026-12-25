import mongoose from 'mongoose';
import { CHANNELS } from '../utils/constants.js';

const reminderJobSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    birthdayId: { type: mongoose.Schema.Types.ObjectId, ref: 'Birthday', required: true, index: true },
    occurrenceYear: { type: Number, required: true },
    daysBefore: { type: Number, required: true, min: 0, max: 60 },
    channel: { type: String, enum: CHANNELS, required: true },
    type: { type: String, enum: ['owner_reminder'], default: 'owner_reminder' },
    localDate: { type: String, required: true }, // YYYY-MM-DD in user timezone
    birthdayDateStr: { type: String, required: true }, // e.g. 20 January
    scheduledAt: { type: Date, required: true },
    nextAttemptAt: { type: Date, required: true },
    status: {
      type: String,
      enum: [
        'pending',
        'processing',
        'sent',
        'delivered',
        'read',
        'failed',
        'skipped',
        'expired',
        'cancelled',
        'deferred',
        'unknown_outcome',
      ],
      default: 'pending',
    },
    attemptCount: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    lockedAt: { type: Date, default: null },
    lockOwner: { type: String, default: null },
    providerMessageId: { type: String, default: null },
    lastError: { type: String, default: null },
    completedAt: { type: Date, default: null },
    idempotencyKey: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

reminderJobSchema.index({ status: 1, scheduledAt: 1 });
reminderJobSchema.index({ status: 1, nextAttemptAt: 1 });
reminderJobSchema.index({ providerMessageId: 1 }, { sparse: true });
reminderJobSchema.index({ userId: 1, channel: 1, status: 1 });

export const ReminderJob = mongoose.model('ReminderJob', reminderJobSchema);
