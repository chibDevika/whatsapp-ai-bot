import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;

import qrcodeTerminal from 'qrcode-terminal';
import qrcode from 'qrcode';
import express from 'express';

import { config } from './config.js';
import { chat, clearHistory, getStats } from './gemini.js';
import { appendNote } from './notes.js';

let client;
let currentQR = null;

// ─────────────────────────────────────────────
// QR Web Server
// Visit http://localhost:3000 to scan the QR when deploying to cloud.
// ─────────────────────────────────────────────
const app = express();

app.get('/', async (req, res) => {
  if (!currentQR) {
    return res.send(`
      <html><body style="font-family:sans-serif;text-align:center;padding:40px">
        <h2>✅ WhatsApp is connected!</h2>
        <p>Your bot is running. You can close this page.</p>
      </body></html>
    `);
  }

  try {
    const qrImageUrl = await qrcode.toDataURL(currentQR);
    res.send(`
      <html><body style="font-family:sans-serif;text-align:center;padding:40px">
        <h2>📱 Scan this QR code with WhatsApp</h2>
        <p>Open WhatsApp → Settings → Linked Devices → Link a Device</p>
        <img src="${qrImageUrl}" style="width:300px;height:300px" />
        <p><small>This page refreshes every 30 seconds</small></p>
        <script>setTimeout(() => location.reload(), 30000)</script>
      </body></html>
    `);
  } catch (err) {
    res.status(500).send('Error generating QR code');
  }
});

app.listen(config.port, () => {
  console.log(`🌐 QR web page running at http://localhost:${config.port}`);
});

// ─────────────────────────────────────────────
// WhatsApp Client
// ─────────────────────────────────────────────

export function initWhatsApp() {
  client = new Client({
    authStrategy: new LocalAuth({ dataPath: '.wwebjs_auth' }),
    puppeteer: {
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
        '--disable-gpu',
      ],
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    },
  });

  client.on('qr', (qr) => {
    currentQR = qr;
    console.log('\n📱 Scan the QR code below or visit http://localhost:' + config.port);
    qrcodeTerminal.generate(qr, { small: true });
  });

  client.on('authenticated', () => {
    currentQR = null;
    console.log('🔐 WhatsApp authenticated successfully');
  });

  client.on('ready', () => {
    console.log('✅ WhatsApp connected — ready to chat and send scheduled messages.');
  });

  client.on('auth_failure', (msg) => {
    console.error('❌ Authentication failed:', msg);
    console.error('Delete the .wwebjs_auth folder and restart to re-scan the QR code.');
  });

  client.on('disconnected', (reason) => {
    console.warn('⚠️  WhatsApp disconnected:', reason);
    console.log('🔄 Attempting to reconnect in 5 seconds...');
    setTimeout(() => client.initialize(), 5000);
  });

  // "Message yourself" fires as message_create (outgoing), not message (incoming).
  // We filter to only the self-chat (from === to === myPhoneNumber) so the bot
  // never responds to any other WhatsApp conversation.
  let isResponding = false;

  client.on('message_create', async (msg) => {
    if (msg.from !== config.myPhoneNumber || msg.to !== config.myPhoneNumber) return;

    // While the bot is generating/sending a reply, ignore all events to prevent
    // the bot's own outgoing message from re-triggering the handler.
    if (isResponding) return;

    const text = msg.body.trim();
    if (!text) return;

    console.log(`📨 Message received: "${text}"`);
    isResponding = true;
    try {
      // Note-taking — trigger at start: "note: X", "make a note of X"
      const startMatch = text.match(/^(?:note(?:\s+this)?|make a note(?:\s+of)?|save this|remember|jot (?:this )?down|add to (?:my )?notes?)[:\s]+(.+)/is);
      // Note-taking — trigger at end: "X make a note of it", "X note this", etc.
      const endMatch = text.match(/^(.+?)\s*,?\s*(?:make a note of (?:it|this)|note (?:this|it)|save (?:this|it)|add (?:this|it) to (?:my )?notes?)\s*[.!]?$/is);

      if (startMatch || endMatch) {
        const noteContent = (startMatch ? startMatch[1] : endMatch[1]).trim();
        try {
          await appendNote(noteContent);
          await msg.reply('Got it — added to your notes doc.');
        } catch (err) {
          console.error('❌ Failed to save note:', err.message);
          await msg.reply('Sorry, couldn\'t save the note. Check that GOOGLE_DOC_ID and credentials are set up.');
        }
        return;
      }

      if (text === '!help') {
        await msg.reply(
          'Commands:\n' +
          '!help  — show this message\n' +
          '!clear — forget conversation history\n' +
          '!stats — show message count\n' +
          '!ping  — check if bot is alive\n\n' +
          'Just type anything else to chat.'
        );
        return;
      }

      if (text === '!clear') {
        clearHistory(msg.from);
        await msg.reply('Conversation history cleared.');
        return;
      }

      if (text === '!stats') {
        const { messageCount } = getStats(msg.from);
        await msg.reply(`Messages in current session: ${messageCount}`);
        return;
      }

      if (text === '!ping') {
        await msg.reply('Pong! Bot is alive.');
        return;
      }

      try {
        const reply = await chat(msg.from, text);
        await msg.reply(reply);
      } catch (err) {
        console.error('❌ Failed to get AI response:', err.message);
        await msg.reply('Sorry, something went wrong. Try again in a moment.');
      }
    } finally {
      // Small delay so the bot's outgoing message_create fires while isResponding
      // is still true, then we clear the flag.
      setTimeout(() => { isResponding = false; }, 1500);
    }
  });

  client.initialize();
  return client;
}

// ─────────────────────────────────────────────
// Send Message Utility
// Used by the scheduler to proactively message you.
// Messages sent to MY_PHONE_NUMBER appear in your
// "Message yourself" chat in WhatsApp.
// ─────────────────────────────────────────────

export async function sendMessage(to, message) {
  if (!client) throw new Error('WhatsApp client is not initialised yet.');
  await client.sendMessage(to, message);
}

export function getClient() {
  return client;
}
