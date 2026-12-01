// Calendar days are handled as local dates in the form YYYY-MM-DD.

const pad = (value, length = 2) => String(value).padStart(length, '0');

/** The local calendar day of a Date object (not the UTC day). */
export function toIsoDate(date) {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso() {
  return toIsoDate(new Date());
}

/** True only for an existing calendar day written as YYYY-MM-DD. */
export function isValidIsoDate(text) {
  if (typeof text !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/** YYYY-MM-DD to DD.MM.YYYY. */
export function formatGerman(iso) {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}
