// What the printed report shows (project_spec.md section 4).

import { addDays, isValidIsoDate, isWeekend } from './dates.js';

export const EARLIEST_REPORT_DATE = '1900-01-01';
// A mistyped year must not make the app draw hundreds of thousands of days.
export const MAX_REPORT_DAYS = 366;

/** The last 7 days including today. */
export function pastWeek(today) {
  return { start: addDays(today, -6), end: today };
}

/**
 * Returns null for a usable range (both days included), otherwise
 * 'invalid' | 'order' | 'future' | 'too-long'.
 */
export function checkRange(start, end, today) {
  for (const day of [start, end]) {
    if (!isValidIsoDate(day) || day < EARLIEST_REPORT_DATE) return 'invalid';
  }
  if (start > end) return 'order';
  if (end > today) return 'future';
  if (end > addDays(start, MAX_REPORT_DAYS - 1)) return 'too-long';
  return null;
}

/**
 * Collects the data of a checked range.
 *
 * days:      every calendar day, as { date, mood }, with mood null if not recorded
 * segments:  runs of consecutive recorded days, as lists of { index, mood }. The
 *            line is drawn within a run only, so a missed day stays a gap.
 * positives: { date, text } for the days that have a positive thing
 * events:    { index, date, text, number } for the days that have a notable event,
 *            numbered from 1, oldest first
 */
export function buildReport(entries, start, end) {
  const days = [];
  const segments = [];
  const positives = [];
  const events = [];
  let run = null;

  for (let date = start; date <= end; date = addDays(date, 1)) {
    const entry = Object.hasOwn(entries, date) ? entries[date] : null;
    if (entry) {
      if (!run) segments.push((run = []));
      run.push({ index: days.length, mood: entry.mood });
      const text = entry.positive.trim();
      if (text) positives.push({ date, text });
      const event = entry.event.trim();
      if (event) {
        events.push({ index: days.length, date, text: event, number: events.length + 1 });
      }
    } else {
      run = null;
    }
    days.push({ date, mood: entry ? entry.mood : null });
  }

  return { days, segments, positives, events };
}

// Longest ranges with a label under every day.
const DAYS_WITH_WEEKDAY = 16;
const DAYS_WITH_EVERY_LABEL = 31;
const MAX_THINNED_LABELS = 18;

/**
 * Labels of the day axis, as { index, top, bottom, weekend }. `weekday` turns a
 * date into its short name. Short ranges name every day. Longer ranges label
 * fewer days. `weekend` marks a label to be highlighted, which happens only while
 * every day has one: a few highlighted labels would look like all the weekends.
 */
export function axisLabels(days, weekday) {
  const dayOf = (date) => date.slice(8);
  const monthOf = (date) => date.slice(5, 7);
  const dayMonth = (date) => `${dayOf(date)}.${monthOf(date)}.`;

  if (days.length <= DAYS_WITH_WEEKDAY) {
    return days.map(({ date }, index) => ({
      index,
      top: weekday(date),
      bottom: dayMonth(date),
      weekend: isWeekend(date),
    }));
  }
  if (days.length <= DAYS_WITH_EVERY_LABEL) {
    // There is no room for "DD.MM.", so the month stands below its first day.
    return days.map(({ date }, index) => ({
      index,
      top: `${dayOf(date)}.`,
      bottom: index === 0 || dayOf(date) === '01' ? `${monthOf(date)}.` : '',
      weekend: isWeekend(date),
    }));
  }
  const step = Math.ceil(days.length / MAX_THINNED_LABELS);
  return days
    .map(({ date }, index) => ({ index, top: dayMonth(date), bottom: '', weekend: false }))
    .filter(({ index }) => index % step === 0);
}

// Longest range with shaded weekends. Beyond it they become thin stripes.
const DAYS_WITH_SHADING = 92;

/** The positions of the Saturdays and Sundays whose columns are shaded. */
export function shadedDays(days) {
  if (days.length > DAYS_WITH_SHADING) return [];
  return days.flatMap(({ date }, index) => (isWeekend(date) ? [index] : []));
}

/**
 * Short ranges have room for the text of an event below its date. Longer ranges
 * show its number there and explain it in a legend below the chart.
 */
export function showsEventText(dayCount) {
  return dayCount <= DAYS_WITH_WEEKDAY;
}

/**
 * Puts event numbers that would overlap into separate rows. `position` gives the
 * centre of an event and `width` the width of its number, in the same unit.
 * Returns the events with a `row`, counted from 0.
 */
export function markerRows(events, position, width, gap) {
  const rowEnds = [];
  return events.map((event) => {
    const left = position(event) - width(event) / 2;
    let row = rowEnds.findIndex((end) => end + gap <= left);
    if (row === -1) row = rowEnds.length;
    rowEnds[row] = left + width(event);
    return { ...event, row };
  });
}

// Estimated height of what the events add to the first page, in millimetres.
const PLOT_WIDTH = 255;
const EVENT_CHAR_WIDTH = 1.5;
const EVENT_LINE_HEIGHT = 3.4;
// The legend is one running line across the page.
const LEGEND_LINE_WIDTH = 277;
const LEGEND_LINE_HEIGHT = 3.8;
const LEGEND_ITEM_EXTRA = 9; // number and the space after the text
const LEGEND_TITLE_WIDTH = 38;
// The numbers in the chart and the space above the legend.
const LEGEND_MARGIN = 4;

export function eventsHeight(dayCount, events) {
  if (events.length === 0) return 0;
  if (showsEventText(dayCount)) {
    const charsPerLine = Math.floor((PLOT_WIDTH / dayCount - 1) / EVENT_CHAR_WIDTH);
    const longest = Math.max(...events.map(({ text }) => text.length));
    return Math.ceil(longest / charsPerLine) * EVENT_LINE_HEIGHT;
  }
  const width = events.reduce(
    (sum, { text }) => sum + text.length * EVENT_CHAR_WIDTH + LEGEND_ITEM_EXTRA,
    LEGEND_TITLE_WIDTH,
  );
  return LEGEND_MARGIN + Math.ceil(width / LEGEND_LINE_WIDTH) * LEGEND_LINE_HEIGHT;
}

// Estimated space for the list on the first page, in millimetres: two columns.
const LIST_COLUMN_HEIGHT = 84;
const LIST_SIZES = [
  { points: 11, charsPerLine: 52 },
  { points: 10, charsPerLine: 58 },
  { points: 9, charsPerLine: 66 },
];
const SMALLEST_POINTS = 8; // the smallest size the spec allows

/**
 * The font size of the list in points: the largest one that is expected to keep
 * the report on one page. This is an estimate. If the list is longer, it simply
 * continues on the next page. `usedHeight` is the space taken by events.
 */
export function listFontSize(positives, usedHeight = 0) {
  // Fills the columns one after the other, because an entry is never split.
  const fits = ({ points, charsPerLine }) => {
    const lineHeight = points * 0.3528 * 1.3;
    let columns = 1;
    let filled = 0;
    for (const { text } of positives) {
      const height = Math.ceil(text.length / charsPerLine) * lineHeight + 1;
      if (filled + height > LIST_COLUMN_HEIGHT - usedHeight) {
        columns += 1;
        filled = 0;
      }
      filled += height;
    }
    return columns <= 2;
  };
  return LIST_SIZES.find(fits)?.points ?? SMALLEST_POINTS;
}
