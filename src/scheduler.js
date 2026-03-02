import cron from 'node-cron';
import { sendMessage } from './whatsapp.js';
import { generateContent, generateNewsContent } from './gemini.js';
import { config } from './config.js';

// Track all active jobs so we can list or cancel them later
const activeJobs = new Map();

/**
 * Initialise all scheduled jobs.
 * Called once WhatsApp is ready.
 */
export function initScheduler() {
  // ── Morning News Briefing ─────────────────────────────────────────────────
  // Fetches real current news via Gemini + Google Search and sends at 10:00 AM.
  const morningJob = cron.schedule(
    config.schedules.morningReminder,
    async () => {
      console.log('📰 Generating morning news briefing...');
      try {
        const briefing = await generateNewsContent(config.newsPrompt);
        await sendMessage(config.myPhoneNumber, briefing);
        console.log('✅ Morning news briefing sent.');
      } catch (err) {
        console.error('❌ Failed to send morning news briefing:', err.message);
      }
    },
    { timezone: config.timezone }
  );

  // ── Evening AI Summary ───────────────────────────────────────────────────
  // Asks Gemini to generate a summary and sends it to you.
  // Default: every day at 6:00 PM
  const eveningJob = cron.schedule(
    config.schedules.eveningSummary,
    async () => {
      console.log('📰 Generating evening summary...');
      try {
        const summary = await generateContent(config.summaryPrompt);
        await sendMessage(config.myPhoneNumber, `🌆 *Evening Summary*\n\n${summary}`);
        console.log('✅ Evening summary sent.');
      } catch (err) {
        console.error('❌ Failed to send evening summary:', err.message);
      }
    },
    { timezone: config.timezone }
  );

  activeJobs.set('morning-reminder', morningJob);
  activeJobs.set('evening-summary', eveningJob);

  console.log(`⏰ Scheduled jobs active:`);
  console.log(`   • Morning news:     ${config.schedules.morningReminder} (${config.timezone})`);
  console.log(`   • Evening summary:  ${config.schedules.eveningSummary} (${config.timezone})`);
}

/**
 * Add a custom one-off or recurring job at runtime.
 *
 * @param {string} id - A unique name for this job (e.g. "weekly-review")
 * @param {string} cronExpression - Standard cron string, e.g. "0 9 * * 1" (Mondays 9am)
 * @param {string} prompt - The AI prompt to run; its response is sent to you
 * @param {string} [timezone] - Optional timezone override
 *
 * Example usage from index.js:
 *   addCustomJob('weekly-review', '0 9 * * 1', 'Give me a motivational message for the week ahead.');
 */
export function addCustomJob(id, cronExpression, prompt, timezone = config.timezone) {
  if (activeJobs.has(id)) {
    console.warn(`⚠️  Job "${id}" already exists. Stopping old one first.`);
    activeJobs.get(id).stop();
  }

  if (!cron.validate(cronExpression)) {
    throw new Error(`Invalid cron expression: "${cronExpression}"`);
  }

  const job = cron.schedule(
    cronExpression,
    async () => {
      console.log(`⏰ Running custom job: ${id}`);
      try {
        const result = await generateContent(prompt);
        await sendMessage(config.myPhoneNumber, result);
        console.log(`✅ Custom job "${id}" completed.`);
      } catch (err) {
        console.error(`❌ Custom job "${id}" failed:`, err.message);
      }
    },
    { timezone }
  );

  activeJobs.set(id, job);
  console.log(`✅ Custom job "${id}" added: ${cronExpression}`);
  return job;
}

/**
 * Stop a job by its ID.
 * @param {string} id
 */
export function stopJob(id) {
  if (activeJobs.has(id)) {
    activeJobs.get(id).stop();
    activeJobs.delete(id);
    console.log(`🛑 Job "${id}" stopped.`);
  } else {
    console.warn(`⚠️  No job found with id "${id}"`);
  }
}

/**
 * List all active job IDs.
 * @returns {string[]}
 */
export function listJobs() {
  return Array.from(activeJobs.keys());
}
