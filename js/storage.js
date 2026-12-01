// Keeps all entries as one versioned document in a localStorage-like backend.
//
// Nothing is cached: every call reads the stored text again, so a second open
// tab cannot erase entries with an old copy. Text that cannot be read as a
// document is never overwritten.

import { DATA_VERSION, parseDocument, validateEntry } from './entries.js';

const STORAGE_KEY = 'therapy-diagram';

const failure = (reason) => ({ ok: false, reason });

/** A clean copy of the given entries, or null if any of them is invalid. */
function copyValidEntries(pairs) {
  const copy = {};
  for (const [date, entry] of pairs) {
    if (!validateEntry(date, entry)) return null;
    copy[date] = { mood: entry.mood, positive: entry.positive, event: entry.event };
  }
  return copy;
}

/**
 * backend has the getItem and setItem methods of localStorage. It is only
 * touched inside the returned functions, none of which throw.
 */
export function createStore(backend) {
  function readRaw() {
    try {
      return { ok: true, raw: backend.getItem(STORAGE_KEY) };
    } catch {
      return failure('unavailable');
    }
  }

  function load() {
    const stored = readRaw();
    if (!stored.ok) return stored;
    // Only a missing key means "no entries yet". Empty text counts as corrupt.
    if (stored.raw === null) return { ok: true, entries: {} };
    return parseDocument(stored.raw);
  }

  function persist(entries) {
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify({ version: DATA_VERSION, entries }));
    } catch {
      return failure('write-failed');
    }
    return { ok: true, entries };
  }

  /** Adds or replaces the given days and keeps all other stored days. */
  function write(incoming) {
    const current = load();
    if (!current.ok) return current;
    return persist({ ...current.entries, ...incoming });
  }

  /** Removes one day and keeps all others. A day without an entry writes nothing. */
  function removeEntry(date) {
    const current = load();
    if (!current.ok) return current;
    if (!Object.hasOwn(current.entries, date)) return current;
    const { [date]: removed, ...entries } = current.entries;
    return persist(entries);
  }

  function saveEntry(date, entry) {
    const incoming = copyValidEntries([[date, entry]]);
    return incoming ? write(incoming) : failure('invalid-entry');
  }

  /** All or nothing: one invalid entry means nothing is written. */
  function mergeEntries(entries) {
    if (typeof entries !== 'object' || entries === null || Array.isArray(entries)) {
      return failure('invalid-entry');
    }
    const incoming = copyValidEntries(Object.entries(entries));
    return incoming ? write(incoming) : failure('invalid-entry');
  }

  return { load, saveEntry, removeEntry, mergeEntries, readRaw };
}
