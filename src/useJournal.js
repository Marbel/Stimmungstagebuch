// State and data-safety rules of the interface. Browser effects are passed in,
// so this file can be tested without a page.

import { computed, ref } from 'vue';
import { formatGerman, isValidIsoDate, todayIso } from '../js/dates.js';
import { normalizePositive } from '../js/entries.js';
import { backupFileName, findConflicts, parseBackup, serializeBackup } from '../js/backup.js';

const STORAGE_MESSAGES = {
  invalid:
    'Die gespeicherten Daten sind beschädigt oder ungültig. Sie werden nicht überschrieben.',
  'newer-version':
    'Die gespeicherten Daten stammen aus einer neueren Version der App. Sie werden nicht überschrieben.',
  unavailable: 'Der Speicher des Browsers ist nicht verfügbar. Es kann nichts gespeichert werden.',
  'write-failed':
    'Speichern fehlgeschlagen. Möglicherweise ist der Speicher voll. Deine Eingabe bleibt im Formular.',
  'invalid-entry': 'Der Eintrag ist ungültig und wurde nicht gespeichert.',
};

const IMPORT_FILE_MESSAGES = {
  invalid: 'Import nicht möglich: Die Datei ist keine gültige Sicherung. Nichts wurde geändert.',
  'newer-version':
    'Import nicht möglich: Die Sicherung stammt aus einer neueren Version der App. Nichts wurde geändert.',
};

const sameEntry = (a, b) =>
  a === b || (a !== null && b !== null && a.mood === b.mood && a.positive === b.positive);

export function useJournal({ store, confirm, getToday = todayIso }) {
  const today = ref(getToday());
  const date = ref(today.value);
  const mood = ref(null);
  const positive = ref('');
  const entries = ref({});
  const storageProblem = ref(null); // reason why the stored data cannot be read
  const message = ref(null); // { type: 'success' | 'error' | 'info', text }
  const baseline = ref(null); // the stored entry the form was filled from

  let followsToday = true; // the form shows "today", not a deliberately picked day
  let dayNeedsConfirm = false; // unsaved input stayed on a day that is no longer today

  const dirty = computed(
    () =>
      mood.value !== (baseline.value?.mood ?? null) ||
      positive.value !== (baseline.value?.positive ?? ''),
  );
  const hasStoredEntry = computed(() => Object.hasOwn(entries.value, date.value));
  const blocked = computed(
    () => storageProblem.value === 'invalid' || storageProblem.value === 'newer-version',
  );
  const storageMessage = computed(() =>
    storageProblem.value ? STORAGE_MESSAGES[storageProblem.value] : '',
  );

  const say = (type, text) => {
    message.value = { type, text };
  };

  const clearMessage = () => {
    message.value = null;
  };

  /** Reads the stored data again. Returns the result of the store. */
  function reload() {
    const result = store.load();
    storageProblem.value = result.ok ? null : result.reason;
    entries.value = result.ok ? result.entries : {};
    return result;
  }

  function fill() {
    const stored = entries.value[date.value];
    baseline.value = stored ? { ...stored } : null;
    mood.value = stored?.mood ?? null;
    positive.value = stored?.positive ?? '';
  }

  function showDay(day) {
    date.value = day;
    dayNeedsConfirm = false;
    reload();
    fill();
  }

  /** Moves on to a new day. Returns true if the form was moved to the new day. */
  function checkDay() {
    const now = getToday();
    const dayChanged = now !== today.value;
    today.value = now;
    // A form can still be on an earlier day if it had unsaved input at midnight.
    if (!followsToday || date.value === now) return false;
    if (dirty.value) {
      if (!dayChanged) return false;
      dayNeedsConfirm = true;
      say(
        'info',
        `Es ist jetzt ein neuer Tag. Deine Eingabe gilt noch für den ${formatGerman(date.value)}.`,
      );
      return false;
    }
    showDay(now);
    say('info', `Es ist ein neuer Tag. Das Formular zeigt jetzt den ${formatGerman(now)}.`);
    return true;
  }

  function selectDate(next) {
    checkDay();
    if (!isValidIsoDate(next)) {
      say('error', 'Bitte wähle ein gültiges Datum.');
      return false;
    }
    if (next > today.value) {
      say('error', 'Für zukünftige Tage kann nichts gespeichert werden.');
      return false;
    }
    if (next === date.value) return true;
    if (dirty.value && !confirm('Die ungespeicherte Eingabe verwerfen?')) return false;
    date.value = next;
    followsToday = next === today.value;
    dayNeedsConfirm = false;
    clearMessage();
    reload();
    fill();
    return true;
  }

  function selectToday() {
    // The day is looked up now, because it may have changed since the page was drawn.
    checkDay();
    return selectDate(today.value);
  }

  function save() {
    // A form without input that just moved to a new day has nothing to save.
    if (checkDay()) return false;
    if (mood.value === null) {
      say('error', 'Bitte wähle einen Stimmungswert aus.');
      return false;
    }
    if (date.value > today.value) {
      say('error', 'Für zukünftige Tage kann nichts gespeichert werden.');
      return false;
    }
    if (
      dayNeedsConfirm &&
      !confirm(
        `Heute ist der ${formatGerman(today.value)}. Wirklich für den ${formatGerman(date.value)} speichern?`,
      )
    ) {
      return false;
    }

    const fresh = reload();
    if (!fresh.ok) {
      say('error', STORAGE_MESSAGES[fresh.reason]);
      return false;
    }
    const current = fresh.entries[date.value] ?? null;
    if (
      !sameEntry(current, baseline.value) &&
      !confirm(
        `Der Eintrag für den ${formatGerman(date.value)} wurde inzwischen geändert, zum Beispiel in einem anderen Tab. Überschreiben?`,
      )
    ) {
      return false;
    }

    const result = store.saveEntry(date.value, {
      mood: mood.value,
      positive: normalizePositive(positive.value),
    });
    if (!result.ok) {
      say('error', STORAGE_MESSAGES[result.reason]);
      return false;
    }
    entries.value = result.entries;
    dayNeedsConfirm = false;
    fill();
    const saved = `Eintrag für den ${formatGerman(date.value)} gespeichert.`;
    if (followsToday && date.value !== today.value) {
      // Leftover input from an earlier day is saved. Continue with today.
      showDay(today.value);
      say('success', `${saved} Das Formular zeigt jetzt den ${formatGerman(today.value)}.`);
    } else {
      say('success', saved);
    }
    return true;
  }

  function importBackup(text) {
    const parsed = parseBackup(text);
    if (!parsed.ok) {
      say('error', IMPORT_FILE_MESSAGES[parsed.reason]);
      return false;
    }
    const fresh = reload();
    if (!fresh.ok) {
      say('error', STORAGE_MESSAGES[fresh.reason]);
      return false;
    }
    const total = Object.keys(parsed.entries).length;
    const conflicts = findConflicts(fresh.entries, parsed.entries);
    if (
      conflicts.length > 0 &&
      !confirm(
        `Tage in der Sicherung: ${total}. Bereits vorhandene Einträge, die überschrieben werden: ${conflicts.length}. Importieren?`,
      )
    ) {
      say('info', 'Import abgebrochen. Nichts wurde geändert.');
      return false;
    }
    const keepInput = dirty.value;
    const result = store.mergeEntries(parsed.entries);
    if (!result.ok) {
      say(
        'error',
        result.reason === 'write-failed'
          ? 'Import fehlgeschlagen. Möglicherweise ist der Speicher voll. Nichts wurde geändert.'
          : STORAGE_MESSAGES[result.reason],
      );
      return false;
    }
    entries.value = result.entries;
    if (!keepInput) fill();
    say('success', `Import abgeschlossen. Tage in der Sicherung: ${total}.`);
    return true;
  }

  /** Returns { name, content } for a download, or null if the data cannot be read. */
  function createBackup() {
    const fresh = reload();
    if (!fresh.ok) {
      say('error', STORAGE_MESSAGES[fresh.reason]);
      return null;
    }
    return { name: backupFileName(getToday()), content: serializeBackup(fresh.entries) };
  }

  /** The unchanged stored text, for rescuing data the app cannot read. */
  function createRawBackup() {
    const result = store.readRaw();
    if (!result.ok || result.raw === null) {
      say('error', 'Die Rohdaten können nicht gelesen werden.');
      return null;
    }
    // The name starts like a normal backup, so .gitignore covers it.
    return { name: `therapy-diagram-backup-rohdaten-${getToday()}.json`, content: result.raw };
  }

  reload();
  fill();

  return {
    today,
    date,
    mood,
    positive,
    entries,
    message,
    dirty,
    hasStoredEntry,
    blocked,
    storageProblem,
    storageMessage,
    clearMessage,
    checkDay,
    selectDate,
    selectToday,
    save,
    importBackup,
    createBackup,
    createRawBackup,
    say,
  };
}
