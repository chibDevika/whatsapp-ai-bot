import dotenv from 'dotenv';
dotenv.config();

// Validate required environment variables on startup
const required = ['GEMINI_API_KEY', 'MY_PHONE_NUMBER'];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`❌ Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

export const config = {
  // Google Gemini API key — get one free at https://aistudio.google.com/
  geminiApiKey: process.env.GEMINI_API_KEY,

  // Your WhatsApp number in international format without + or spaces
  // e.g. if your number is +91 98765 43210, set this to: 919876543210@c.us
  myPhoneNumber: process.env.MY_PHONE_NUMBER,

  // Timezone for scheduled jobs — find yours at https://en.wikipedia.org/wiki/List_of_tz_database_time_zones
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',

  // Port for the QR code web page (used during cloud deployment)
  port: parseInt(process.env.PORT || '3000', 10),

  // Cron expressions for scheduled jobs (default: 8am and 6pm daily)
  // Cron format: minute hour day month weekday
  schedules: {
    morningReminder: process.env.MORNING_REMINDER_CRON || '0 10 * * *',
    eveningSummary:  process.env.EVENING_SUMMARY_CRON  || '0 18 * * *',
  },

  // Pipe-separated list of reminder messages — one is picked at random each morning
  reminderMessages: (
    process.env.REMINDER_MESSAGES ||
    'Good morning! What are your top 3 priorities today?|Rise and shine! Let\'s make today count.|Morning! Don\'t forget to review your tasks.'
  ).split('|'),

  // The AI prompt used to generate your evening summary
  summaryPrompt: process.env.SUMMARY_PROMPT ||
    'Give me a concise evening summary with: 1) 3 top world news headlines, 2) one interesting tech highlight, 3) a motivational quote to end the day. Keep it brief and friendly.',

  // Gemini model to use
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',

  // Google Docs note-taking
  googleCredentialsPath: process.env.GOOGLE_CREDENTIALS_PATH || '/app/credentials.json',
  googleDocId: process.env.GOOGLE_DOC_ID || '',

  // News briefing prompt (sent at 10am daily using Google Search grounding)
  newsPrompt: process.env.NEWS_PROMPT || `You are a sharp, thoughtful news editor preparing a daily briefing. Use Google Search to find today's most important stories. Quality over quantity — don't fill a slot if there's nothing worthwhile. Search multiple times per category.

Format each story exactly like this:
*[Category] Headline*
3-5 sentences of context and significance.
Source: Publication Name — URL

Categories:
- *World* (5-7 stories): global politics, geopolitics, elections, diplomacy
- *India* (3-5 stories): governance, economy, startups, policy
- *Tech* (2-4 stories): semiconductors, space, biotech, big tech — do NOT include AI here
- *AI* (4-6 stories): model releases, real-world deployments, industry direction — write with genuine curiosity, not as a changelog
- *Reading* (4-6 stories): notable longform from The New Yorker, The Atlantic, Aeon, Noema, Rest of World, NYRB, WSJ

Start with today's date as a header. Aim for ~20 stories total.`,
};
