import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePositive, validateEntry, parseDocument } from '../js/entries.js';

const doc = (entries, version = 1) => JSON.stringify({ version, entries });
const invalid = { ok: false, reason: 'invalid' };

test('accepts whole moods from -10 to 10', () => {
  for (const mood of [-10, -5, 0, 5, 10]) {
    assert.ok(validateEntry('2026-12-01', { mood, positive: '' }), String(mood));
  }
  for (const mood of [-11, 11, 1.5, '3', undefined, null, NaN]) {
    assert.equal(validateEntry('2026-12-01', { mood, positive: '' }), false, String(mood));
  }
});

test('limits the positive thing to 200 characters', () => {
  assert.ok(validateEntry('2026-12-01', { mood: 0, positive: 'a'.repeat(200) }));
  assert.equal(validateEntry('2026-12-01', { mood: 0, positive: 'a'.repeat(201) }), false);
});

test('normalizes typed text to one trimmed line', () => {
  assert.equal(normalizePositive('  Spaziergang\r\nim Park  '), 'Spaziergang im Park');
  assert.equal(normalizePositive(undefined), '');
});

test('parses a valid document', () => {
  const entries = { '2026-12-01': { mood: -3, positive: 'Müsli "lecker"' } };
  assert.deepEqual(parseDocument(doc(entries)), { ok: true, entries });
});

test('parses a document containing a later date than today', () => {
  assert.equal(parseDocument(doc({ '2999-01-01': { mood: 1, positive: '' } })).ok, true);
});

test('rejects corrupt text, wrong shapes and a single bad entry', () => {
  const good = { mood: 1, positive: '' };
  const cases = [
    '{',
    'null',
    '[]',
    '{"name":"x"}',
    doc([]),
    doc({}, 0),
    doc({ '2026-12-01': good, '2026-12-02': { mood: 11, positive: '' } }),
    '{"version":1,"entries":{"__proto__":{"mood":1,"positive":""}}}',
  ];
  for (const text of cases) assert.deepEqual(parseDocument(text), invalid, text);
});

test('reports a newer data version', () => {
  assert.deepEqual(parseDocument(doc({}, 2)), { ok: false, reason: 'newer-version' });
});
