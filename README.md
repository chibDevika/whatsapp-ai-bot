# 🤖 WhatsApp AI Bot

A personal WhatsApp AI assistant powered by **Google Gemini** (free tier).

**Features:**
- Chat with AI directly via WhatsApp
- Conversation memory (remembers context within a session)
- Daily morning reminders at a set time
- Evening AI-generated summaries (news, highlights, quotes)
- Custom scheduled prompts (e.g. weekly planning, lunch facts)

---

## Prerequisites

- **Node.js 18+** — [Download here](https://nodejs.org/)
- **A Google account** — for the free Gemini API key
- **Your own WhatsApp** — the bot links to your existing account like WhatsApp Web does

---

## Step 1 — Get a Free Gemini API Key

1. Go to [https://aistudio.google.com/](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click **"Get API key"** → **"Create API key"**
4. Copy the key — you'll need it shortly

> The free tier gives you **1,500 requests/day** and **1 million tokens/minute** — more than enough for personal use.

---

## Step 2 — Set Up the Project Locally

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env
```

Now open `.env` and fill in:

- `GEMINI_API_KEY` — the key from Step 1
- `MY_PHONE_NUMBER` — your number in format `919876543210@c.us` (country code + number + `@c.us`, no `+` or spaces)
- `TIMEZONE` — your timezone, e.g. `Asia/Kolkata` (see [full list](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones))

Everything else has sensible defaults you can change later.

---

## Step 3 — Run It Locally (First Time)

```bash
npm start
```

A QR code will appear in your terminal. Scan it with WhatsApp:

> WhatsApp → Settings → Linked Devices → Link a Device

Once scanned, you'll see `✅ WhatsApp bot is ready!`. The auth session is saved to `.wwebjs_auth/` so you won't need to scan again on future restarts.

**Test it:** Send a message to yourself from another phone — the bot will reply!

---

## Step 4 — Customise Your Schedules

Edit `src/index.js` and uncomment any of the example `addCustomJob(...)` calls, or add your own:

```js
addCustomJob(
  'weekly-planning',       // unique job ID
  '0 9 * * 1',            // every Monday at 9am (crontab.guru is helpful)
  'Give me a motivational message and 3 tips for a productive week.'
);
```

You can also change the morning reminder messages and evening summary prompt via `.env`.

---

## Step 5 — Deploy to the Cloud (Run 24/7 for Free)

To keep the bot running without your laptop being on, deploy it to a free cloud server.

### Option A — Railway (Easiest, ~$1–2/month)

1. Push your code to a GitHub repo (make sure `.env` is in `.gitignore`)
2. Go to [railway.app](https://railway.app/) and create a free account
3. New Project → Deploy from GitHub repo
4. Add your environment variables in Railway's **Variables** tab (same as your `.env`)
5. Railway auto-detects the Dockerfile and builds it
6. Once deployed, open the public URL — you'll see the QR code page
7. Scan the QR with WhatsApp and you're live

### Option B — Fly.io (Free Tier)

1. Install the [Fly CLI](https://fly.io/docs/hands-on/install-flyctl/)
2. Run `fly auth login` and `fly launch` in the project folder
3. Set env vars: `fly secrets set GEMINI_API_KEY=xxx MY_PHONE_NUMBER=xxx ...`
4. Run `fly deploy`
5. Open the app URL to scan the QR code

> **Important for cloud:** After scanning the QR code, the `.wwebjs_auth/` folder is created inside the container. If the container restarts, you'll need to scan again. To avoid this on Railway, attach a **Volume** to persist the auth folder.

---

## Available WhatsApp Commands

Once the bot is running, message yourself:

| Command | What it does |
|---------|-------------|
| (any message) | Chat with Gemini AI |
| `!help` | Show all commands |
| `!clear` | Clear conversation memory |
| `!stats` | See how many messages are in memory |
| `!ping` | Check if bot is alive |

---

## Project Structure

```
whatsapp-ai-bot/
├── src/
│   ├── index.js       # Entry point — starts everything
│   ├── config.js      # Reads environment variables
│   ├── whatsapp.js    # WhatsApp client + QR web page + message handler
│   ├── gemini.js      # Gemini AI wrapper with conversation memory
│   └── scheduler.js   # Cron job manager for scheduled messages
├── .env.example       # Template for environment variables
├── .gitignore
├── Dockerfile         # For cloud deployment
└── package.json
```

---

## Troubleshooting

**QR code not showing?** — Delete `.wwebjs_auth/` and restart.

**"Authentication failed"?** — Same fix: delete `.wwebjs_auth/` and restart.

**Bot not responding?** — Check that `MY_PHONE_NUMBER` is in the right format: `919876543210@c.us`.

**Scheduled messages not arriving?** — Double-check your `TIMEZONE` value matches your local timezone exactly.

**Gemini API errors?** — You may have hit the free tier limit. Check [Google AI Studio](https://aistudio.google.com/) for quota details.

---

## Important Notes

- This bot links to your **personal WhatsApp account** like WhatsApp Web. WhatsApp's Terms of Service technically don't allow bots on personal accounts, though for personal use it's very rarely an issue.
- Never commit your `.env` file — it contains your API key.
- Conversation memory resets when the bot restarts. For persistent memory, you'd need to add a database (SQLite is a simple option).
