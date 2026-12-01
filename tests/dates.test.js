import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toIsoDate, todayIso, isValidIsoDate, formatGerman } from '../js/dates.js';

test('uses the local day just after midnight', () => {
  assert.equal(toIsoDate(new Date(2026, 11, 1, 0, 5)), '2026-12-01');
  assert.equal(toIsoDate(new Date(2026, 11, 1, 23, 55)), '2026-12-01');
});

test('todayIso is a valid date', () => {
  assert.ok(isValidIsoDate(todayIso()));
});

test('accepts only existing calendar days', () => {
  assert.ok(isValidIsoDate('2028-02-29'));
  for (const bad of ['2026-02-29', '2026-13-01', '2026-00-10', '2026-1-1', '01.12.2026', '', null]) {
    assert.equal(isValidIsoDate(bad), false, String(bad));
  }
});

test('formats a date in German', () => {
  assert.equal(formatGerman('2026-12-01'), '01.12.2026');
});
