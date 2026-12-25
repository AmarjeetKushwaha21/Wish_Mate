import mongoose from 'mongoose';
import { TONES, TEMPLATE_LANGUAGES } from '../utils/constants.js';

const messageTemplateSchema = new mongoose.Schema(
  {
    relationship: { type: String, required: true, trim: true },
    tone: { type: String, enum: TONES, required: true },
    language: { type: String, enum: TEMPLATE_LANGUAGES, default: 'en' },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    body: { type: String, required: true, trim: true, maxlength: 1000 },
    isSystem: { type: Boolean, default: false },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

messageTemplateSchema.index({ isSystem: 1, relationship: 1, tone: 1, language: 1 });
messageTemplateSchema.index({ userId: 1 });

export const MessageTemplate = mongoose.model('MessageTemplate', messageTemplateSchema);
