import mongoose from 'mongoose';
import { RELATIONSHIPS, CHANNELS } from '../utils/constants.js';

const reminderRuleSchema = new mongoose.Schema(
  {
    daysBefore: { type: Number, required: true, min: 0, max: 60 },
    channel: { type: String, enum: CHANNELS, default: 'email' },
    time: { type: String, default: '09:00', match: /^\d{2}:\d{2}$/ },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const memorySchema = new mongoose.Schema(
  {
    year: { type: Number, required: true, min: 1900, max: 2200 },
    gift: { type: String, default: '', maxlength: 300 },
    cake: { type: String, default: '', maxlength: 200 },
    celebration: { type: String, default: '', maxlength: 500 },
    notes: { type: String, default: '', maxlength: 1000 },
  },
  { timestamps: true }
);

const birthdaySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    birthDay: { type: Number, required: true, min: 1, max: 31 },
    birthMonth: { type: Number, required: true, min: 1, max: 12 },
    birthYear: { type: Number, default: null, min: 1900, max: 2200 },
    relationship: { type: String, enum: RELATIONSHIPS, default: 'Other' },
    phoneE164: { type: String, default: null },
    email: { type: String, default: null, lowercase: true, trim: true },
    waWishOptIn: { type: Boolean, default: false },
    photo: { type: String, default: null },
    notes: { type: String, default: '', maxlength: 1500 },
    giftIdeas: { type: String, default: '', maxlength: 1000 },
    favoriteCake: { type: String, default: '', maxlength: 200 },
    favoriteColor: { type: String, default: '', maxlength: 100 },
    customWish: { type: String, default: '', maxlength: 1000 },
    memories: { type: [memorySchema], default: [] },
    reminders: { type: [reminderRuleSchema], default: [] },
    remindersEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

birthdaySchema.index({ userId: 1, birthMonth: 1, birthDay: 1 });
birthdaySchema.index({ userId: 1, relationship: 1 });
birthdaySchema.index({ userId: 1, name: 1 });

export const Birthday = mongoose.model('Birthday', birthdaySchema);
