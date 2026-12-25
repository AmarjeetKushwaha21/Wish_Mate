import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 160 },
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    emailVerifiedAt: { type: Date, default: null },
    photo: { type: String, default: null },
    role: { type: String, enum: ['user'], default: 'user' },
    acceptedTermsAt: { type: Date, default: null },

    // General preferences
    timezone: { type: String, default: 'Asia/Kolkata' },
    leapDayPreference: { type: String, enum: ['feb28', 'mar01'], default: 'feb28' },
    defaultReminderTime: { type: String, default: '09:00' },
    defaultChannel: { type: String, enum: ['email', 'whatsapp'], default: 'email' },
    language: { type: String, enum: ['en', 'hi', 'hinglish'], default: 'en' },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    quietHours: {
      enabled: { type: Boolean, default: false },
      start: { type: String, default: '22:00' },
      end: { type: String, default: '07:00' },
    },

    // Independent Email channel preferences
    emailSettings: {
      enabled: { type: Boolean, default: true },
      lastTestSentAt: { type: Date, default: null },
      lastSentAt: { type: Date, default: null },
      lastStatus: { type: String, default: null },
      lastError: { type: String, default: null },
    },

    // Independent personal WhatsApp reminder preferences (account owner ONLY)
    whatsappSettings: {
      enabled: { type: Boolean, default: false },
      countryCode: { type: String, default: '+91' },
      phoneE164: { type: String, default: null, index: true, sparse: true },
      verificationStatus: {
        type: String,
        enum: ['unverified', 'test_sent', 'verified', 'revoked'],
        default: 'unverified',
      },
      verifiedAt: { type: Date, default: null },
      consent: {
        granted: { type: Boolean, default: false },
        grantedAt: { type: Date, default: null },
        revokedAt: { type: Date, default: null },
        source: { type: String, enum: ['settings_ui', 'webhook_stop', null], default: null },
      },
      preferences: {
        includeRelationship: { type: Boolean, default: true },
        defaultTime: { type: String, default: '09:00' },
      },
      lastTestSentAt: { type: Date, default: null },
      lastSentAt: { type: Date, default: null },
      lastStatus: { type: String, default: null },
      lastError: { type: String, default: null },
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    email: this.email,
    emailVerified: this.emailVerified,
    emailVerifiedAt: this.emailVerifiedAt,
    photo: this.photo,
    timezone: this.timezone,
    leapDayPreference: this.leapDayPreference,
    defaultReminderTime: this.defaultReminderTime,
    defaultChannel: this.defaultChannel,
    language: this.language,
    theme: this.theme,
    quietHours: this.quietHours,
    emailSettings: this.emailSettings,
    whatsappSettings: {
      enabled: Boolean(this.whatsappSettings?.enabled),
      countryCode: this.whatsappSettings?.countryCode || '+91',
      phoneE164: this.whatsappSettings?.phoneE164 || '',
      verificationStatus: this.whatsappSettings?.verificationStatus || 'unverified',
      verifiedAt: this.whatsappSettings?.verifiedAt || null,
      consent: {
        granted: Boolean(this.whatsappSettings?.consent?.granted),
        grantedAt: this.whatsappSettings?.consent?.grantedAt || null,
        revokedAt: this.whatsappSettings?.consent?.revokedAt || null,
        source: this.whatsappSettings?.consent?.source || null,
      },
      preferences: {
        includeRelationship: this.whatsappSettings?.preferences?.includeRelationship ?? true,
        defaultTime: this.whatsappSettings?.preferences?.defaultTime || '09:00',
      },
      lastTestSentAt: this.whatsappSettings?.lastTestSentAt || null,
      lastSentAt: this.whatsappSettings?.lastSentAt || null,
      lastStatus: this.whatsappSettings?.lastStatus || null,
      lastError: this.whatsappSettings?.lastError || null,
    },
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
