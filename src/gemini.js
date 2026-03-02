import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from './config.js';

const genAI = new GoogleGenerativeAI(config.geminiApiKey);
const model = genAI.getGenerativeModel({ model: config.geminiModel });

// Store conversation history per WhatsApp chat ID
// Each entry: { role: 'user' | 'model', parts: [{ text: string }] }
const conversations = new Map();

// System instruction prepended to every conversation
const SYSTEM_PROMPT = `You are a helpful personal AI assistant on WhatsApp.
Be concise and friendly. Use plain text — no markdown formatting like **bold** or *italics*
since WhatsApp uses its own formatting. Keep responses short and to the point unless the user
asks for detail. If asked about yourself, say you're a personal assistant powered by Google Gemini.`;

/**
 * Send a message to Gemini and get a response.
 * Maintains per-chat conversation history automatically.
 *
 * @param {string} chatId - The WhatsApp chat ID (e.g. "919876543210@c.us")
 * @param {string} userMessage - The message text from the user
 * @returns {Promise<string>} - Gemini's response
 */
export async function chat(chatId, userMessage) {
  // Get or initialise conversation history for this chat
  if (!conversations.has(chatId)) {
    conversations.set(chatId, []);
  }
  const history = conversations.get(chatId);

  // Create a chat session with existing history
  const chatSession = model.startChat({
    history,
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    generationConfig: {
      maxOutputTokens: 800,
      temperature: 0.9,
    },
  });

  const result = await chatSession.sendMessage(userMessage);
  const responseText = result.response.text();

  // Append this exchange to the history
  history.push(
    { role: 'user',  parts: [{ text: userMessage }] },
    { role: 'model', parts: [{ text: responseText }] }
  );

  // Cap history at the last 20 messages (10 back-and-forth exchanges)
  // to stay within token limits and keep responses relevant
  if (history.length > 20) {
    conversations.set(chatId, history.slice(-20));
  }

  return responseText;
}

/**
 * Generate a one-off response from a prompt (no conversation context).
 * Used for scheduled summaries and reminders.
 *
 * @param {string} prompt
 * @returns {Promise<string>}
 */
export async function generateContent(prompt) {
  const result = await model.generateContent(prompt);
  return result.response.text();
}

/**
 * Generate a news briefing using Google Search grounding so Gemini
 * fetches real, current stories rather than relying on training data.
 *
 * @param {string} prompt
 * @returns {Promise<string>}
 */
export async function generateNewsContent(prompt) {
  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    tools: [{ googleSearch: {} }],
  });
  return result.response.text();
}

/**
 * Wipe the conversation history for a given chat.
 * Called when user sends !clear command.
 *
 * @param {string} chatId
 */
export function clearHistory(chatId) {
  conversations.delete(chatId);
}

/**
 * Return conversation stats for a given chat.
 * Useful for debugging.
 *
 * @param {string} chatId
 * @returns {{ messageCount: number }}
 */
export function getStats(chatId) {
  const history = conversations.get(chatId) || [];
  return { messageCount: history.length };
}
