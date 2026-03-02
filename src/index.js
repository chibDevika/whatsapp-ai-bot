/**
 * WhatsApp AI Bot — Entry Point
 *
 * Starts the WhatsApp client, waits for it to be ready,
 * then activates the scheduler.
 *
 * To add more custom scheduled jobs, uncomment the examples at the bottom.
 */

import { initWhatsApp, getClient } from './whatsapp.js';
import { initScheduler, addCustomJob } from './scheduler.js';

console.log('🚀 Starting WhatsApp AI Bot...');
console.log('────────────────────────────────');

// Step 1: Start WhatsApp
// This will either show a QR code (first run) or auto-connect (subsequent runs)
const client = initWhatsApp();

// Step 2: Once WhatsApp is connected, start the scheduled jobs
client.on('ready', () => {
  initScheduler();
  console.log('────────────────────────────────');
  console.log('🤖 Bot is fully up and running!');
  console.log('────────────────────────────────');

  // ── Optional: Add extra custom scheduled jobs below ──────────────────────
  //
  // Format: addCustomJob(id, cronExpression, prompt, timezone?)
  //
  // Example 1: Monday morning weekly planning prompt
  // addCustomJob(
  //   'weekly-planning',
  //   '0 9 * * 1',  // Every Monday at 9am
  //   'It\'s Monday! Give me a short motivational message and 3 tips for having a productive week.'
  // );
  //
  // Example 2: Friday afternoon wrap-up
  // addCustomJob(
  //   'friday-wrapup',
  //   '0 17 * * 5',  // Every Friday at 5pm
  //   'It\'s Friday evening. Suggest 3 things I should wrap up before the weekend and 2 fun things to do this weekend.'
  // );
  //
  // Example 3: Daily lunch fact
  // addCustomJob(
  //   'lunch-fact',
  //   '0 13 * * *',  // Every day at 1pm
  //   'Share one interesting science or history fact in 2-3 sentences. Make it conversational and fun.'
  // );
  // ─────────────────────────────────────────────────────────────────────────
});

// Graceful shutdown handling
process.on('SIGINT', async () => {
  console.log('\n⛔ Shutting down...');
  await getClient()?.destroy();
  process.exit(0);
});

process.on('unhandledRejection', (reason) => {
  console.error('⚠️  Unhandled promise rejection:', reason);
});
