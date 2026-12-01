// Creating and checking backup files (project_spec.md section 3).
// A backup uses the same document format as the stored data.

import { DATA_VERSION, parseDocument } from './entries.js';

export function backupFileName(todayIso) {
  return `therapy-diagram-backup-${todayIso}.json`;
}

export function serializeBackup(entries) {
  return JSON.stringify({ version: DATA_VERSION, entries }, null, 2);
}

/**
 * Checks a whole backup file before anything is imported.
 * Returns { ok: true, entries } or { ok: false, reason: 'invalid' | 'newer-version' }.
 */
export function parseBackup(text) {
  // Some editors add a byte-order mark, which JSON.parse rejects.
  return parseDocument(String(text).replace(/^﻿/, ''));
}

/** Sorted dates that have an entry on both sides, even if the two are equal. */
export function findConflicts(current, incoming) {
  return Object.keys(incoming)
    .filter((date) => Object.hasOwn(current, date))
    .sort();
}
