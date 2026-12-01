// Rules for entries and the document format shared by storage and backups.
//
// entries:  { "YYYY-MM-DD": { mood: number, positive: string, event: string } }
// document: { version: DATA_VERSION, entries }
//
// Version 1 had no `event`. Such documents are still read, with an empty event.

import { isValidIsoDate } from './dates.js';

export const DATA_VERSION = 2;
export const MOOD_MIN = -10;
export const MOOD_MAX = 10;
export const MAX_POSITIVE_LENGTH = 200;
export const MAX_EVENT_LENGTH = 40;

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Makes typed text a single line without surrounding spaces. */
export function normalizeLine(text) {
  return String(text ?? '').replace(/[\r\n]+/g, ' ').trim();
}

/** Does not depend on the current date, so stored data never expires. */
export function validateEntry(date, entry) {
  return (
    isValidIsoDate(date) &&
    isPlainObject(entry) &&
    Number.isInteger(entry.mood) &&
    entry.mood >= MOOD_MIN &&
    entry.mood <= MOOD_MAX &&
    typeof entry.positive === 'string' &&
    entry.positive.length <= MAX_POSITIVE_LENGTH &&
    typeof entry.event === 'string' &&
    entry.event.length <= MAX_EVENT_LENGTH
  );
}

/**
 * Parses the text of a stored document or a backup file.
 * Returns { ok: true, entries } or { ok: false, reason: 'invalid' | 'newer-version' }.
 * One bad entry rejects the whole document, so nothing is dropped silently.
 */
export function parseDocument(text) {
  const invalid = { ok: false, reason: 'invalid' };
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return invalid;
  }
  if (!isPlainObject(data) || !Number.isInteger(data.version)) return invalid;
  if (data.version > DATA_VERSION) return { ok: false, reason: 'newer-version' };
  if (data.version < 1 || !isPlainObject(data.entries)) return invalid;

  const entries = {};
  for (const [date, stored] of Object.entries(data.entries)) {
    const entry = data.version === 1 && isPlainObject(stored) ? { ...stored, event: '' } : stored;
    if (!validateEntry(date, entry)) return invalid;
    entries[date] = { mood: entry.mood, positive: entry.positive, event: entry.event };
  }
  return { ok: true, entries };
}
