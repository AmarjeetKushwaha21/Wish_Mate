import { MessageTemplate } from '../models/MessageTemplate.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { getEnv } from '../config/env.js';

export const SYSTEM_TEMPLATES = [
  // Parents / Family
  {
    relationship: 'Family',
    tone: 'Heartfelt',
    language: 'en',
    title: 'Warm family gratitude',
    body: 'Happy Birthday, {name}! Thank you for your endless love, guidance, and warmth. Wishing you good health, peace, and happiness all year long.',
  },
  {
    relationship: 'Family',
    tone: 'Respectful',
    language: 'hi',
    title: 'परिवार के लिए शुभकामना',
    body: 'जन्मदिन की हार्दिक शुभकामनाएँ, {name}! आपका आशीर्वाद और साथ हमेशा हमारे लिए सबसे बड़ी ताकत है। ईश्वर आपको उत्तम स्वास्थ्य और ढेर सारी खुशियाँ दें।',
  },
  {
    relationship: 'Family',
    tone: 'Heartfelt',
    language: 'hinglish',
    title: 'Apnon ke liye pyara wish',
    body: 'Happy Birthday, {name}! Aapka pyar aur saath hamesha hamare liye sabse special hai. Bhagwan aapko achhi sehat aur bahut saari khushiyan de.',
  },
  // Best Friend
  {
    relationship: 'Best Friend',
    tone: 'Heartfelt',
    language: 'en',
    title: 'Best friend celebration',
    body: 'Happy Birthday, {name}! So grateful for every laugh, late-night talk, and memory we share. Hope this year brings you everything you have been working toward!',
  },
  {
    relationship: 'Best Friend',
    tone: 'Funny',
    language: 'en',
    title: 'Playful best friend wish',
    body: 'Happy Birthday, {name}! Another year older, still refusing to act like an adult. Let us celebrate properly before you start giving unsolicited life advice!',
  },
  {
    relationship: 'Best Friend',
    tone: 'Funny',
    language: 'hinglish',
    title: 'Dosti wala mazedaar wish',
    body: 'Happy Birthday, {name}! Ek aur saal bada ho gaya, par dimaag abhi bhi wahi hai. Party pending hai bhai—bhoolna mat!',
  },
  // Close Friend
  {
    relationship: 'Close Friend',
    tone: 'Simple',
    language: 'en',
    title: 'Warm & simple friend wish',
    body: 'Happy Birthday, {name}! Wishing you a relaxed, joyful day surrounded by good food and your favorite people. Cheers to a wonderful year ahead!',
  },
  {
    relationship: 'Close Friend',
    tone: 'Heartfelt',
    language: 'hinglish',
    title: 'Close friend special note',
    body: 'Happy Birthday, {name}! Tum jaise dost milna bahut rare hota hai. Aaj ka din enjoy karo aur aane wala saal super successful ho!',
  },
  // Relative
  {
    relationship: 'Relative',
    tone: 'Respectful',
    language: 'en',
    title: 'Polite family relative wish',
    body: 'Happy Birthday, {name}! Sending warm wishes to you and everyone at home. May the coming year bring great health, happiness, and prosperity.',
  },
  {
    relationship: 'Relative',
    tone: 'Simple',
    language: 'hi',
    title: 'सरल शुभकामना संदेश',
    body: 'जन्मदिन मुबारक हो, {name}! आपको और आपके परिवार को ढेर सारी शुभकामनाएँ। आपका आने वाला वर्ष सुख, शांति और समृद्धि से भरा रहे।',
  },
  // College Friend
  {
    relationship: 'College Friend',
    tone: 'Short',
    language: 'en',
    title: 'Quick college friend note',
    body: 'Happy Birthday, {name}! Hope you are doing awesome. Wishing you success and great memories this year—let us catch up soon!',
  },
  {
    relationship: 'College Friend',
    tone: 'Funny',
    language: 'hinglish',
    title: 'College nostalgia wish',
    body: 'Happy Birthday, {name}! Canteen se corporate tak ka safar kamaal raha. Aaj enjoy kar aur jaldi plan banate hain milne ka!',
  },
  // Colleague
  {
    relationship: 'Colleague',
    tone: 'Professional',
    language: 'en',
    title: 'Professional birthday greeting',
    body: 'Happy Birthday, {name}! Wishing you a fantastic year ahead filled with good health, personal happiness, and continued success. Enjoy your special day!',
  },
  {
    relationship: 'Colleague',
    tone: 'Short',
    language: 'en',
    title: 'Short workplace wish',
    body: 'Warm birthday wishes, {name}! Great working with you—hope you have a wonderful celebration today.',
  },
  // Partner
  {
    relationship: 'Partner',
    tone: 'Heartfelt',
    language: 'en',
    title: 'Heartfelt partner wish',
    body: 'Happy Birthday, {name}! Every day feels brighter and calmer with you in my life. I am so lucky to celebrate you today and always.',
  },
  {
    relationship: 'Partner',
    tone: 'Heartfelt',
    language: 'hinglish',
    title: 'Special partner message',
    body: 'Happy Birthday, {name}! Tumhari smile aur saath mera har din special bana dete hain. Hamesha khush raho—aaj ka din poora tumhara hai.',
  },
  // General
  {
    relationship: 'General',
    tone: 'Simple',
    language: 'en',
    title: 'Classic birthday wish',
    body: 'Happy Birthday, {name}! Wishing you a day filled with smiles and a year packed with good health, peace, and great moments.',
  },
  {
    relationship: 'General',
    tone: 'Short',
    language: 'hi',
    title: 'संक्षिप्त जन्मदिन बधाई',
    body: 'जन्मदिन की बहुत-बहुत बधाई, {name}! आपका दिन और आने वाला साल खुशियों से भरा रहे।',
  },
];

export async function seedSystemTemplates() {
  let inserted = 0;
  for (const tpl of SYSTEM_TEMPLATES) {
    const res = await MessageTemplate.updateOne(
      { isSystem: true, relationship: tpl.relationship, tone: tpl.tone, language: tpl.language, title: tpl.title },
      { $setOnInsert: { ...tpl, isSystem: true, userId: null } },
      { upsert: true }
    );
    if (res.upsertedCount > 0) inserted += 1;
  }
  return inserted;
}

// Allow running directly via `npm run seed`
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seedTemplates.js');
if (isDirectRun) {
  (async () => {
    const env = getEnv();
    if (!env.mongoUri) {
      console.error('MONGODB_URI is not configured in server/.env.');
      process.exit(1);
    }
    await connectDB(env.mongoUri);
    const count = await seedSystemTemplates();
    console.log(`Seed complete: ${count} new system wish templates added.`);
    await disconnectDB();
  })().catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
}
