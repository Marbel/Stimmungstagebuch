import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/storage.js';
import { useJournal } from '../src/useJournal.js';

const KEY = 'therapy-diagram';

function memoryBackend(raw = null) {
  const data = new Map(raw === null ? [] : [[KEY, raw]]);
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

function setup({ backend = memoryBackend(), answer = true } = {}) {
  const state = { today: '2026-12-01', answer, questions: [] };
  const store = createStore(backend);
  const journal = useJournal({
    store,
    getToday: () => state.today,
    confirm: (text) => {
      state.questions.push(text);
      return state.answer;
    },
  });
  return { journal, store, backend, state };
}

const backup = (entries) => JSON.stringify({ version: 2, entries });

test('saves today and shows it again after a restart', async () => {
  const { journal, backend } = setup();
  journal.mood.value = 0;
  journal.positive.value = '  Spaziergang  ';
  assert.ok(await journal.save());
  assert.match(journal.message.value.text, /01\.12\.2026/);

  const reopened = setup({ backend }).journal;
  assert.equal(reopened.mood.value, 0);
  assert.equal(reopened.positive.value, 'Spaziergang');
});

test('does not save without a mood', async () => {
  const { journal, backend } = setup();
  assert.equal(await journal.save(), false);
  assert.equal(backend.data.size, 0);
  assert.equal(journal.message.value.type, 'error');
});

test('asks before discarding input when the date changes', async () => {
  const { journal, state } = setup({ answer: false });
  journal.mood.value = 2;
  assert.equal(await journal.selectDate('2026-11-30'), false);
  assert.equal(journal.date.value, '2026-12-01');
  assert.equal(journal.mood.value, 2);
  state.answer = true;
  assert.ok(await journal.selectDate('2026-11-30'));
  assert.equal(journal.mood.value, null);
});

test('rejects future dates', async () => {
  const { journal } = setup();
  assert.equal(await journal.selectDate('2026-12-02'), false);
  assert.equal(journal.date.value, '2026-12-01');
});

test('asks before overwriting an entry changed elsewhere', async () => {
  const { journal, store, state } = setup({ answer: false });
  store.saveEntry('2026-12-01', { mood: 3, positive: 'anderer Tab', event: '' });
  journal.mood.value = -1;
  assert.equal(await journal.save(), false);
  assert.equal(state.questions.length, 1);
  assert.equal(store.load().entries['2026-12-01'].positive, 'anderer Tab');
  state.answer = true;
  assert.ok(await journal.save());
  assert.equal(store.load().entries['2026-12-01'].mood, -1);
});

test('moves an untouched form to the new day without saving', async () => {
  const { journal, state } = setup();
  journal.mood.value = 1;
  await journal.save();
  state.today = '2026-12-02';
  assert.equal(await journal.save(), false);
  assert.equal(journal.date.value, '2026-12-02');
  assert.equal(journal.mood.value, null);
});

test('asks which day is meant when input is left over from yesterday', async () => {
  const { journal, store, state } = setup({ answer: false });
  journal.mood.value = 4;
  state.today = '2026-12-02';
  assert.equal(await journal.save(), false);
  assert.equal(journal.date.value, '2026-12-01');
  assert.deepEqual(store.load().entries, {});
  state.answer = true;
  assert.ok(await journal.save());
  assert.equal(store.load().entries['2026-12-01'].mood, 4);
});

test('after saving leftover input the form moves on, so yesterday is not overwritten', async () => {
  const { journal, store, state } = setup();
  journal.mood.value = -3;
  state.today = '2026-12-02';
  journal.checkDay();
  assert.ok(await journal.save());
  assert.equal(journal.date.value, '2026-12-02');
  journal.mood.value = 4;
  assert.ok(await journal.save());
  assert.equal(store.load().entries['2026-12-01'].mood, -3);
  assert.equal(store.load().entries['2026-12-02'].mood, 4);
});

test('a form whose leftover input was undone moves to today', async () => {
  const { journal, state } = setup();
  journal.positive.value = 'x';
  state.today = '2026-12-02';
  journal.checkDay();
  journal.positive.value = '';
  journal.checkDay();
  assert.equal(journal.date.value, '2026-12-02');
});

test('selecting today after midnight shows the new day', async () => {
  const { journal, state } = setup();
  await journal.selectDate('2026-11-20');
  state.today = '2026-12-02';
  assert.ok(await journal.selectToday());
  assert.equal(journal.date.value, '2026-12-02');
});

test('a cancelled import changes nothing, including new days', async () => {
  const { journal, store } = setup({ answer: false });
  store.saveEntry('2026-11-01', { mood: 1, positive: '', event: '' });
  const text = backup({
    '2026-11-01': { mood: 2, positive: '', event: '' },
    '2026-11-02': { mood: 3, positive: '', event: '' },
  });
  assert.equal(await journal.importBackup(text), false);
  assert.deepEqual(store.load().entries, { '2026-11-01': { mood: 1, positive: '', event: '' } });
});

test('import refills an untouched form and keeps unsaved input', async () => {
  const clean = setup().journal;
  await clean.importBackup(backup({ '2026-12-01': { mood: 5, positive: 'neu', event: '' } }));
  assert.equal(clean.mood.value, 5);

  const { journal, state } = setup();
  journal.mood.value = -2;
  await journal.importBackup(backup({ '2026-12-01': { mood: 5, positive: 'neu', event: '' } }));
  assert.equal(journal.mood.value, -2);
  state.answer = false;
  assert.equal(await journal.save(), false, 'saving over the imported entry asks first');
});

test('an invalid import file changes nothing', async () => {
  const { journal, backend } = setup();
  assert.equal(await journal.importBackup('keine Sicherung'), false);
  assert.equal(backend.data.size, 0);
});

test('corrupt stored data blocks writing and can be downloaded unchanged', async () => {
  const backend = memoryBackend('{kaputt');
  const { journal } = setup({ backend });
  assert.ok(journal.blocked.value);
  journal.mood.value = 1;
  assert.equal(await journal.save(), false);
  assert.equal(await journal.importBackup(backup({})), false);
  assert.equal(journal.createBackup(), null);
  assert.equal(journal.createRawBackup().content, '{kaputt');
  assert.equal(backend.data.get(KEY), '{kaputt');
});

test('while a question is open, other actions are ignored', async () => {
  let answer;
  const questions = [];
  const store = createStore(memoryBackend());
  const journal = useJournal({
    store,
    getToday: () => '2026-12-01',
    confirm: (text) => {
      questions.push(text);
      return new Promise((resolve) => (answer = resolve));
    },
  });
  journal.mood.value = 2;
  const first = journal.selectDate('2026-11-20');
  assert.equal(await journal.selectDate('2026-11-21'), false);
  assert.equal(await journal.save(), false);
  assert.equal(journal.date.value, '2026-12-01');
  answer(true);
  assert.ok(await first);
  assert.equal(journal.date.value, '2026-11-20');
  assert.equal(questions.length, 1);
  assert.deepEqual(store.load().entries, {});
});

test('asks again if the entry changes while the overwrite question is open', async () => {
  const store = createStore(memoryBackend());
  let count = 0;
  const journal = useJournal({
    store,
    getToday: () => '2026-12-01',
    confirm: async () => {
      count += 1;
      if (count === 1) store.saveEntry('2026-12-01', { mood: 7, positive: 'noch neuer', event: '' });
      return count === 1;
    },
  });
  store.saveEntry('2026-12-01', { mood: 3, positive: 'anderer Tab', event: '' });
  journal.mood.value = -1;
  assert.equal(await journal.save(), false);
  assert.equal(count, 2);
  assert.equal(store.load().entries['2026-12-01'].positive, 'noch neuer');
});

test('a failed write keeps the input and reports the error', async () => {
  const backend = memoryBackend();
  backend.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  const { journal } = setup({ backend });
  journal.mood.value = 1;
  journal.positive.value = 'bleibt';
  assert.equal(await journal.save(), false);
  assert.equal(journal.positive.value, 'bleibt');
  assert.match(journal.message.value.text, /fehlgeschlagen/);
});

test('deletes the shown entry only after confirmation', async () => {
  const { journal, store, state } = setup({ answer: false });
  store.saveEntry('2026-11-30', { mood: 2, positive: 'bleibt', event: '' });
  journal.mood.value = 1;
  state.answer = true;
  await journal.save();

  state.answer = false;
  assert.equal(await journal.remove(), false);
  assert.match(state.questions.at(-1), /01\.12\.2026 löschen/);
  assert.equal(store.load().entries['2026-12-01'].mood, 1);

  state.answer = true;
  assert.ok(await journal.remove());
  assert.deepEqual(Object.keys(store.load().entries), ['2026-11-30']);
  assert.equal(journal.mood.value, null);
  assert.equal(journal.hasStoredEntry.value, false);
  assert.equal(journal.dirty.value, false);
  assert.match(journal.message.value.text, /gelöscht/);
});

test('the delete question mentions unsaved input', async () => {
  const { journal, state } = setup();
  journal.mood.value = 1;
  await journal.save();
  journal.positive.value = 'noch nicht gespeichert';
  state.answer = false;
  await journal.remove();
  assert.match(state.questions.at(-1), /ungespeicherte Eingabe/);
  assert.equal(journal.positive.value, 'noch nicht gespeichert');
});

test('asks again before deleting an entry changed elsewhere', async () => {
  const { journal, store, state } = setup();
  journal.mood.value = 1;
  await journal.save();
  store.saveEntry('2026-12-01', { mood: 8, positive: 'anderer Tab', event: '' });
  let count = 0;
  Object.defineProperty(state, 'answer', { get: () => ++count === 1 });
  assert.equal(await journal.remove(), false);
  assert.equal(count, 2);
  assert.match(state.questions.at(-1), /inzwischen geändert/);
  assert.equal(store.load().entries['2026-12-01'].mood, 8);
});

test('an entry already deleted elsewhere keeps unsaved input', async () => {
  const { journal, store } = setup();
  journal.mood.value = 1;
  await journal.save();
  journal.positive.value = 'bleibt';
  store.removeEntry('2026-12-01');
  assert.equal(await journal.remove(), false);
  assert.equal(journal.positive.value, 'bleibt');
  assert.equal(journal.hasStoredEntry.value, false);
});

test('a failed delete keeps the entry and reports the error', async () => {
  const { journal, backend, store } = setup();
  journal.mood.value = 1;
  await journal.save();
  backend.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  assert.equal(await journal.remove(), false);
  assert.equal(store.load().entries['2026-12-01'].mood, 1);
  assert.match(journal.message.value.text, /Löschen fehlgeschlagen/);
});

test('saves the event as one trimmed line and shows it again', async () => {
  const { journal, backend } = setup();
  journal.mood.value = -4;
  journal.event.value = '  Streit\nim Büro  ';
  assert.ok(await journal.save());
  assert.equal(setup({ backend }).journal.event.value, 'Streit im Büro');
});

test('a changed event counts as unsaved input', async () => {
  const { journal, state } = setup({ answer: false });
  journal.event.value = 'Prüfung';
  assert.ok(journal.dirty.value);
  assert.equal(await journal.selectDate('2026-11-30'), false);
  assert.equal(state.questions.length, 1);
  assert.equal(journal.event.value, 'Prüfung');
});

test('asks before overwriting an event that changed elsewhere', async () => {
  const { journal, store, state } = setup();
  journal.mood.value = 1;
  await journal.save();
  store.saveEntry('2026-12-01', { mood: 1, positive: '', event: 'anderer Tab' });
  state.answer = false;
  journal.mood.value = 2;
  assert.equal(await journal.save(), false);
  assert.equal(state.questions.length, 1);
  assert.equal(store.load().entries['2026-12-01'].event, 'anderer Tab');
});
