import { google } from 'googleapis';
import { config } from './config.js';

function getAuth() {
  return new google.auth.GoogleAuth({
    keyFile: config.googleCredentialsPath,
    scopes: ['https://www.googleapis.com/auth/documents'],
  });
}

/**
 * Append a timestamped note to the configured Google Doc.
 * New notes are inserted at the top (newest first).
 *
 * @param {string} content - The note text to save
 */
export async function appendNote(content) {
  if (!config.googleDocId) {
    throw new Error('GOOGLE_DOC_ID is not set in environment variables.');
  }

  const auth = getAuth();
  const client = await auth.getClient();
  const docs = google.docs({ version: 'v1', auth: client });

  const timestamp = new Date().toLocaleString('en-IN', {
    timeZone: config.timezone,
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // Insert at index 1 (just after document start) so newest notes appear at the top
  const text = `[${timestamp}]\n${content}\n\n`;

  await docs.documents.batchUpdate({
    documentId: config.googleDocId,
    requestBody: {
      requests: [
        {
          insertText: {
            location: { index: 1 },
            text,
          },
        },
      ],
    },
  });
}
