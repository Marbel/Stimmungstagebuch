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

const backup = (entries) => JSON.stringify({ version: 1, entries });

test('saves today and shows it again after a restart', () => {
  const { journal, backend } = setup();
  journal.mood.value = 0;
  journal.positive.value = '  Spaziergang  ';
  assert.ok(journal.save());
  assert.match(journal.message.value.text, /01\.12\.2026/);

  const reopened = setup({ backend }).journal;
  assert.equal(reopened.mood.value, 0);
  assert.equal(reopened.positive.value, 'Spaziergang');
});

test('does not save without a mood', () => {
  const { journal, backend } = setup();
  assert.equal(journal.save(), false);
  assert.equal(backend.data.size, 0);
  assert.equal(journal.message.value.type, 'error');
});

test('asks before discarding input when the date changes', () => {
  const { journal, state } = setup({ answer: false });
  journal.mood.value = 2;
  assert.equal(journal.selectDate('2026-11-30'), false);
  assert.equal(journal.date.value, '2026-12-01');
  assert.equal(journal.mood.value, 2);
  state.answer = true;
  assert.ok(journal.selectDate('2026-11-30'));
  assert.equal(journal.mood.value, null);
});

test('rejects future dates', () => {
  const { journal } = setup();
  assert.equal(journal.selectDate('2026-12-02'), false);
  assert.equal(journal.date.value, '2026-12-01');
});

test('asks before overwriting an entry changed elsewhere', () => {
  const { journal, store, state } = setup({ answer: false });
  store.saveEntry('2026-12-01', { mood: 3, positive: 'anderer Tab' });
  journal.mood.value = -1;
  assert.equal(journal.save(), false);
  assert.equal(state.questions.length, 1);
  assert.equal(store.load().entries['2026-12-01'].positive, 'anderer Tab');
  state.answer = true;
  assert.ok(journal.save());
  assert.equal(store.load().entries['2026-12-01'].mood, -1);
});

test('moves an untouched form to the new day without saving', () => {
  const { journal, state } = setup();
  journal.mood.value = 1;
  journal.save();
  state.today = '2026-12-02';
  assert.equal(journal.save(), false);
  assert.equal(journal.date.value, '2026-12-02');
  assert.equal(journal.mood.value, null);
});

test('asks which day is meant when input is left over from yesterday', () => {
  const { journal, store, state } = setup({ answer: false });
  journal.mood.value = 4;
  state.today = '2026-12-02';
  assert.equal(journal.save(), false);
  assert.equal(journal.date.value, '2026-12-01');
  assert.deepEqual(store.load().entries, {});
  state.answer = true;
  assert.ok(journal.save());
  assert.equal(store.load().entries['2026-12-01'].mood, 4);
});

test('after saving leftover input the form moves on, so yesterday is not overwritten', () => {
  const { journal, store, state } = setup();
  journal.mood.value = -3;
  state.today = '2026-12-02';
  journal.checkDay();
  assert.ok(journal.save());
  assert.equal(journal.date.value, '2026-12-02');
  journal.mood.value = 4;
  assert.ok(journal.save());
  assert.equal(store.load().entries['2026-12-01'].mood, -3);
  assert.equal(store.load().entries['2026-12-02'].mood, 4);
});

test('a form whose leftover input was undone moves to today', () => {
  const { journal, state } = setup();
  journal.positive.value = 'x';
  state.today = '2026-12-02';
  journal.checkDay();
  journal.positive.value = '';
  journal.checkDay();
  assert.equal(journal.date.value, '2026-12-02');
});

test('selecting today after midnight shows the new day', () => {
  const { journal, state } = setup();
  journal.selectDate('2026-11-20');
  state.today = '2026-12-02';
  assert.ok(journal.selectToday());
  assert.equal(journal.date.value, '2026-12-02');
});

test('a cancelled import changes nothing, including new days', () => {
  const { journal, store } = setup({ answer: false });
  store.saveEntry('2026-11-01', { mood: 1, positive: '' });
  const text = backup({
    '2026-11-01': { mood: 2, positive: '' },
    '2026-11-02': { mood: 3, positive: '' },
  });
  assert.equal(journal.importBackup(text), false);
  assert.deepEqual(store.load().entries, { '2026-11-01': { mood: 1, positive: '' } });
});

test('import refills an untouched form and keeps unsaved input', () => {
  const clean = setup().journal;
  clean.importBackup(backup({ '2026-12-01': { mood: 5, positive: 'neu' } }));
  assert.equal(clean.mood.value, 5);

  const { journal, state } = setup();
  journal.mood.value = -2;
  journal.importBackup(backup({ '2026-12-01': { mood: 5, positive: 'neu' } }));
  assert.equal(journal.mood.value, -2);
  state.answer = false;
  assert.equal(journal.save(), false, 'saving over the imported entry asks first');
});

test('an invalid import file changes nothing', () => {
  const { journal, backend } = setup();
  assert.equal(journal.importBackup('keine Sicherung'), false);
  assert.equal(backend.data.size, 0);
});

test('corrupt stored data blocks writing and can be downloaded unchanged', () => {
  const backend = memoryBackend('{kaputt');
  const { journal } = setup({ backend });
  assert.ok(journal.blocked.value);
  journal.mood.value = 1;
  assert.equal(journal.save(), false);
  assert.equal(journal.importBackup(backup({})), false);
  assert.equal(journal.createBackup(), null);
  assert.equal(journal.createRawBackup().content, '{kaputt');
  assert.equal(backend.data.get(KEY), '{kaputt');
});

test('a failed write keeps the input and reports the error', () => {
  const backend = memoryBackend();
  backend.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  const { journal } = setup({ backend });
  journal.mood.value = 1;
  journal.positive.value = 'bleibt';
  assert.equal(journal.save(), false);
  assert.equal(journal.positive.value, 'bleibt');
  assert.match(journal.message.value.text, /fehlgeschlagen/);
});
