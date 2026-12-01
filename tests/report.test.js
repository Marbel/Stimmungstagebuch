import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, weekdayGerman } from '../js/dates.js';
import {
  MAX_REPORT_DAYS,
  axisLabels,
  buildReport,
  checkRange,
  eventsHeight,
  listFontSize,
  markerRows,
  pastWeek,
  shadedDays,
  showsEventText,
} from '../js/report.js';

const entry = (mood, positive = '', event = '') => ({ mood, positive, event });
const daysFrom = (start, count) =>
  Array.from({ length: count }, (_, i) => ({ date: addDays(start, i), mood: null }));
const short = (date) => weekdayGerman(date).slice(0, 2);

test('addDays crosses months, years, leap days and clock changes', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2026-03-28', 2), '2026-03-30');
  assert.equal(addDays('2026-10-24', 2), '2026-10-26');
});

test('names the weekday in German', () => {
  assert.equal(weekdayGerman('2026-12-01'), 'Dienstag');
  assert.equal(weekdayGerman('2026-11-29'), 'Sonntag');
});

test('the past week is the last 7 days including today', () => {
  assert.deepEqual(pastWeek('2026-12-01'), { start: '2026-11-25', end: '2026-12-01' });
});

test('checks a custom range', () => {
  const today = '2026-12-01';
  assert.equal(checkRange('2026-11-01', '2026-11-30', today), null);
  assert.equal(checkRange(today, today, today), null);
  assert.equal(checkRange('', today, today), 'invalid');
  assert.equal(checkRange('0002-12-01', today, today), 'invalid');
  assert.equal(checkRange('2026-11-31', today, today), 'invalid');
  assert.equal(checkRange('2026-11-02', '2026-11-01', today), 'order');
  assert.equal(checkRange('2026-11-01', '2026-12-02', today), 'future');
  assert.equal(checkRange(addDays(today, 1 - MAX_REPORT_DAYS), today, today), null);
  assert.equal(checkRange(addDays(today, -MAX_REPORT_DAYS), today, today), 'too-long');
});

test('lists every day, with both ends of the range', () => {
  const entries = {
    '2026-11-24': entry(9),
    '2026-11-25': entry(-10),
    '2026-12-01': entry(10),
    '2026-12-02': entry(9),
  };
  const report = buildReport(entries, '2026-11-25', '2026-12-01');
  assert.equal(report.days.length, 7);
  assert.deepEqual(report.days[0], { date: '2026-11-25', mood: -10 });
  assert.deepEqual(report.days[6], { date: '2026-12-01', mood: 10 });
  assert.equal(report.days[1].mood, null);
});

test('a missed day splits the line, and a single day stays a point', () => {
  const entries = {
    '2026-11-01': entry(1),
    '2026-11-02': entry(0),
    '2026-11-04': entry(-3),
    '2026-11-06': entry(4),
    '2026-11-07': entry(5),
  };
  const { segments } = buildReport(entries, '2026-11-01', '2026-11-07');
  assert.deepEqual(segments, [
    [
      { index: 0, mood: 1 },
      { index: 1, mood: 0 },
    ],
    [{ index: 3, mood: -3 }],
    [
      { index: 5, mood: 4 },
      { index: 6, mood: 5 },
    ],
  ]);
});

test('the list leaves out days without a positive thing, oldest first', () => {
  const entries = {
    '2026-11-03': entry(2, 'Kino'),
    '2026-11-01': entry(1, ' Spaziergang '),
    '2026-11-02': entry(0, '   '),
  };
  const report = buildReport(entries, '2026-11-01', '2026-11-03');
  assert.deepEqual(report.positives, [
    { date: '2026-11-01', text: 'Spaziergang' },
    { date: '2026-11-03', text: 'Kino' },
  ]);
  assert.equal(report.days[1].mood, 0);
});

test('a range without entries has no points and no list', () => {
  const report = buildReport({}, '2026-11-01', '2026-11-07');
  assert.equal(report.days.length, 7);
  assert.deepEqual(report.segments, []);
  assert.deepEqual(report.positives, []);
});

test('short ranges label every day with weekday and date', () => {
  const labels = axisLabels(daysFrom('2026-11-30', 14), short);
  assert.equal(labels.length, 14);
  assert.deepEqual(labels[0], { index: 0, top: 'Mo', bottom: '30.11.', weekend: false });
});

test('a month labels every day and names the month where it starts', () => {
  const labels = axisLabels(daysFrom('2026-11-15', 31), short);
  assert.equal(labels.length, 31);
  assert.deepEqual(labels[0], { index: 0, top: '15.', bottom: '11.', weekend: true });
  assert.deepEqual(labels[1], { index: 1, top: '16.', bottom: '', weekend: false });
  assert.deepEqual(labels[16], { index: 16, top: '01.', bottom: '12.', weekend: false });
});

test('long ranges label fewer days', () => {
  for (const count of [32, 90, MAX_REPORT_DAYS]) {
    const labels = axisLabels(daysFrom('2026-01-01', count), short);
    assert.ok(labels.length <= 18, `${count} days: ${labels.length} labels`);
    assert.equal(labels[0].top, '01.01.');
  }
});

test('the list font shrinks for fuller lists but never below 8 pt', () => {
  const list = (count, length) =>
    Array.from({ length: count }, () => ({ text: 'x'.repeat(length) }));
  assert.equal(listFontSize([]), 11);
  assert.equal(listFontSize(list(14, 45)), 11);
  assert.equal(listFontSize(list(31, 45)), 9);
  // Six such entries are three per column. A seventh would need a fourth row.
  assert.equal(listFontSize(list(6, 200)), 11);
  assert.equal(listFontSize(list(7, 200)), 10);
  assert.equal(listFontSize(list(31, 200)), 8);
});

test('numbers the events of a range, oldest first, and leaves out empty ones', () => {
  const entries = {
    '2026-11-03': entry(2, '', 'Besuch'),
    '2026-11-01': entry(1, '', ' Prüfung '),
    '2026-11-02': entry(0, 'Tee', '  '),
  };
  assert.deepEqual(buildReport(entries, '2026-11-01', '2026-11-03').events, [
    { index: 0, date: '2026-11-01', text: 'Prüfung', number: 1 },
    { index: 2, date: '2026-11-03', text: 'Besuch', number: 2 },
  ]);
});

test('event text stands below the date for up to 16 days', () => {
  assert.ok(showsEventText(1));
  assert.ok(showsEventText(16));
  assert.equal(showsEventText(17), false);
});

test('event numbers that would overlap move to another row', () => {
  const events = [0, 1, 2, 3, 8].map((index) => ({ index }));
  const rows = markerRows(
    events,
    ({ index }) => index * 2,
    () => 4,
    0.5,
  ).map(({ row }) => row);
  assert.deepEqual(rows, [0, 1, 2, 0, 0]);
});

test('events take space from the list', () => {
  const events = (count) => Array.from({ length: count }, () => ({ text: 'x'.repeat(40) }));
  assert.equal(eventsHeight(31, []), 0);
  assert.ok(eventsHeight(14, events(3)) > eventsHeight(7, events(3)));
  assert.ok(eventsHeight(31, events(31)) > eventsHeight(31, events(4)));
  const list = Array.from({ length: 14 }, () => ({ text: 'x'.repeat(45) }));
  assert.ok(listFontSize(list, 45) < listFontSize(list));
});

test('weekend labels are highlighted while every day has a label', () => {
  const weekends = (count) =>
    axisLabels(daysFrom('2026-11-30', count), short)
      .filter(({ weekend }) => weekend)
      .map(({ index }) => index);
  assert.deepEqual(weekends(7), [5, 6]);
  assert.deepEqual(weekends(31), [5, 6, 12, 13, 19, 20, 26, 27]);
  assert.deepEqual(weekends(32), []);
});

test('weekends are shaded for ranges of up to 92 days', () => {
  // 30.11.2026 is a Monday.
  assert.deepEqual(shadedDays(daysFrom('2026-11-30', 14)), [5, 6, 12, 13]);
  assert.deepEqual(shadedDays(daysFrom('2026-11-29', 1)), [0]);
  assert.deepEqual(shadedDays(daysFrom('2026-11-30', 5)), []);
  assert.equal(shadedDays(daysFrom('2026-11-30', 92)).length, 26);
  assert.deepEqual(shadedDays(daysFrom('2026-11-30', 93)), []);
});
