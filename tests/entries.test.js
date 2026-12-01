import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLine, validateEntry, parseDocument } from '../js/entries.js';

const doc = (entries, version = 2) => JSON.stringify({ version, entries });
const invalid = { ok: false, reason: 'invalid' };

test('accepts whole moods from -10 to 10', () => {
  for (const mood of [-10, -5, 0, 5, 10]) {
    assert.ok(validateEntry('2026-12-01', { mood, positive: '', event: '' }), String(mood));
  }
  for (const mood of [-11, 11, 1.5, '3', undefined, null, NaN]) {
    assert.equal(validateEntry('2026-12-01', { mood, positive: '', event: '' }), false, String(mood));
  }
});

test('limits the positive thing to 200 characters', () => {
  assert.ok(validateEntry('2026-12-01', { mood: 0, positive: 'a'.repeat(200), event: '' }));
  assert.equal(validateEntry('2026-12-01', { mood: 0, positive: 'a'.repeat(201), event: '' }), false);
});

test('normalizes typed text to one trimmed line', () => {
  assert.equal(normalizeLine('  Spaziergang\r\nim Park  '), 'Spaziergang im Park');
  assert.equal(normalizeLine(undefined), '');
});

test('parses a valid document', () => {
  const entries = { '2026-12-01': { mood: -3, positive: 'Müsli "lecker"', event: '' } };
  assert.deepEqual(parseDocument(doc(entries)), { ok: true, entries });
});

test('parses a document containing a later date than today', () => {
  assert.equal(parseDocument(doc({ '2999-01-01': { mood: 1, positive: '', event: '' } })).ok, true);
});

test('rejects corrupt text, wrong shapes and a single bad entry', () => {
  const good = { mood: 1, positive: '', event: '' };
  const cases = [
    '{',
    'null',
    '[]',
    '{"name":"x"}',
    doc([]),
    doc({}, 0),
    doc({ '2026-12-01': good, '2026-12-02': { mood: 11, positive: '', event: '' } }),
    '{"version":2,"entries":{"__proto__":{"mood":1,"positive":"","event":""}}}',
  ];
  for (const text of cases) assert.deepEqual(parseDocument(text), invalid, text);
});

test('reports a newer data version', () => {
  assert.deepEqual(parseDocument(doc({}, 3)), { ok: false, reason: 'newer-version' });
});

test('limits the notable event to 40 characters', () => {
  assert.ok(validateEntry('2026-12-01', { mood: 0, positive: '', event: 'a'.repeat(40) }));
  assert.equal(
    validateEntry('2026-12-01', { mood: 0, positive: '', event: 'a'.repeat(41) }),
    false,
  );
});

test('reads a version 1 document with empty events', () => {
  const text = doc({ '2026-11-30': { mood: -3, positive: 'Tee' } }, 1);
  assert.deepEqual(parseDocument(text), {
    ok: true,
    entries: { '2026-11-30': { mood: -3, positive: 'Tee', event: '' } },
  });
});

test('a version 2 entry without an event is invalid', () => {
  assert.deepEqual(parseDocument(doc({ '2026-11-30': { mood: 1, positive: '' } })), invalid);
});

test('a version 1 document with a bad entry is still rejected', () => {
  assert.deepEqual(parseDocument(doc({ '2026-11-30': null }, 1)), invalid);
  assert.deepEqual(parseDocument(doc({ '2026-11-30': { mood: 11, positive: '' } }, 1)), invalid);
});
