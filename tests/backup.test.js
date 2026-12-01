import test from 'node:test';
import assert from 'node:assert/strict';

import {
  backupFileName,
  serializeBackup,
  parseBackup,
  findConflicts,
} from '../js/backup.js';
import { DATA_VERSION } from '../js/entries.js';

// Made-up entries only.
const sample = {
  '2026-11-30': { mood: -10, positive: 'Spaziergang über die grüne Brücke, Öl & Käse, süß', event: '' },
  '2026-12-01': { mood: 0, positive: 'Sie sagte "schön" und \'danke\' \\ <b>', event: '' },
  '2028-02-29': { mood: 5, positive: '', event: '' },
};

const doc = (entries, version = DATA_VERSION) => JSON.stringify({ version, entries });

test('the backup file is named after the given day', () => {
  assert.equal(backupFileName('2026-12-01'), 'therapy-diagram-backup-2026-12-01.json');
});

test('a backup is JSON with the data version and the entries', () => {
  assert.deepEqual(JSON.parse(serializeBackup(sample)), {
    version: DATA_VERSION,
    entries: sample,
  });
});

test('exported entries parse back unchanged', () => {
  assert.deepEqual(parseBackup(serializeBackup(sample)), { ok: true, entries: sample });
});

test('an export without entries can be imported', () => {
  assert.deepEqual(parseBackup(serializeBackup({})), { ok: true, entries: {} });
});

test('files that are not a valid backup are rejected as invalid', () => {
  const cases = {
    'empty file': '',
    'not JSON': 'Stimmung: gut',
    'truncated file': serializeBackup(sample).slice(0, -5),
    'unrelated JSON object': '{"name":"something else"}',
    'unrelated JSON array': '[1,2,3]',
    'JSON null': 'null',
    'missing entries': JSON.stringify({ version: DATA_VERSION }),
  };
  for (const [label, text] of Object.entries(cases)) {
    assert.deepEqual(parseBackup(text), { ok: false, reason: 'invalid' }, label);
  }
});

test('one bad entry rejects the whole file', () => {
  const text = doc({ ...sample, '2026-11-29': { mood: 11, positive: '', event: '' } });
  assert.deepEqual(parseBackup(text), { ok: false, reason: 'invalid' });
});

test('a backup from a newer version is rejected as newer-version', () => {
  assert.deepEqual(parseBackup(doc(sample, DATA_VERSION + 1)), {
    ok: false,
    reason: 'newer-version',
  });
});

test('a file starting with a byte-order mark is accepted', () => {
  assert.deepEqual(parseBackup('﻿' + serializeBackup(sample)), {
    ok: true,
    entries: sample,
  });
});

test('every day on both sides is a conflict, sorted, even if unchanged', () => {
  const current = {
    '2026-12-01': { mood: 1, positive: 'a', event: '' },
    '2026-11-30': { mood: 2, positive: 'b', event: '' },
    '2026-11-01': { mood: 3, positive: '', event: '' },
  };
  const incoming = {
    '2026-12-01': { mood: -3, positive: 'changed', event: '' },
    '2026-10-15': { mood: 0, positive: '', event: '' },
    '2026-11-30': { mood: 2, positive: 'b', event: '' },
  };
  assert.deepEqual(findConflicts(current, incoming), ['2026-11-30', '2026-12-01']);
});

test('there are no conflicts without shared days', () => {
  assert.deepEqual(findConflicts({}, sample), []);
  assert.deepEqual(findConflicts(sample, {}), []);
});

test('finding conflicts changes neither argument', () => {
  const current = structuredClone(sample);
  const incoming = structuredClone(sample);
  findConflicts(current, incoming);
  assert.deepEqual(current, sample);
  assert.deepEqual(incoming, sample);
});

test('a version 1 backup can still be imported', () => {
  const text = doc({ '2026-11-30': { mood: 2, positive: 'b' } }, 1);
  assert.deepEqual(parseBackup(text), {
    ok: true,
    entries: { '2026-11-30': { mood: 2, positive: 'b', event: '' } },
  });
});
