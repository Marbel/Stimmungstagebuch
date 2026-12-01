import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createStore } from '../js/storage.js';

// All entries here are made up.
const KEY = 'therapy-diagram';

function fakeBackend(initial) {
  const items = new Map();
  if (initial !== undefined) items.set(KEY, initial);
  return {
    items,
    writes: 0,
    getItem(key) {
      return items.has(key) ? items.get(key) : null;
    },
    setItem(key, value) {
      this.writes += 1;
      items.set(key, String(value));
    },
  };
}

const documentText = (entries, version = 1) => JSON.stringify({ version, entries });

const throwing = () => {
  throw new Error('blocked');
};

test('an empty backend loads as no entries without writing', () => {
  const backend = fakeBackend();
  assert.deepEqual(createStore(backend).load(), { ok: true, entries: {} });
  assert.equal(backend.writes, 0);
});

test('a saved entry is stored as a version 1 document and found by a new store', () => {
  const backend = fakeBackend();
  const entry = { mood: -3, positive: 'Spaziergang "im Grünen"' };
  const expected = { ok: true, entries: { '2026-03-01': entry } };

  assert.deepEqual(createStore(backend).saveEntry('2026-03-01', entry), expected);
  assert.deepEqual(JSON.parse(backend.items.get(KEY)), {
    version: 1,
    entries: { '2026-03-01': entry },
  });
  assert.deepEqual([...backend.items.keys()], [KEY]);
  assert.deepEqual(createStore(backend).load(), expected);
});

test('saving the same date twice leaves one entry with the newer content', () => {
  const store = createStore(fakeBackend());
  store.saveEntry('2026-03-01', { mood: 1, positive: 'alt' });
  store.saveEntry('2026-03-01', { mood: 2, positive: 'neu' });
  assert.deepEqual(store.load().entries, { '2026-03-01': { mood: 2, positive: 'neu' } });
});

test('positive text is stored as given and extra properties are dropped', () => {
  const store = createStore(fakeBackend());
  const result = store.saveEntry('2026-03-01', { mood: 0, positive: '  Tee  ', extra: 1 });
  assert.deepEqual(result.entries, { '2026-03-01': { mood: 0, positive: '  Tee  ' } });
  assert.deepEqual(store.load(), result);
});

test('changing passed-in or returned objects does not change stored entries', () => {
  const store = createStore(fakeBackend());
  const entry = { mood: 1, positive: 'Tee' };
  const result = store.saveEntry('2026-03-01', entry);
  entry.mood = 5;
  result.entries['2026-03-01'].mood = -10;
  assert.equal(store.load().entries['2026-03-01'].mood, 1);
});

test('a save keeps an entry that another store wrote after this one loaded', () => {
  const backend = fakeBackend();
  const first = createStore(backend);
  const second = createStore(backend);
  first.load();
  second.saveEntry('2026-03-01', { mood: 1, positive: '' });

  const result = first.saveEntry('2026-03-02', { mood: 2, positive: '' });
  assert.deepEqual(Object.keys(result.entries).sort(), ['2026-03-01', '2026-03-02']);
  assert.deepEqual(second.load(), result);
});

test('a merge replaces incoming days, keeps all others and reads fresh', () => {
  const backend = fakeBackend();
  const first = createStore(backend);
  first.saveEntry('2026-03-01', { mood: 1, positive: 'bleibt' });
  first.saveEntry('2026-03-02', { mood: 1, positive: 'alt' });
  createStore(backend).saveEntry('2026-03-04', { mood: 4, positive: 'anderer Tab' });

  const result = first.mergeEntries({
    '2026-03-02': { mood: -2, positive: 'neu' },
    '2026-03-03': { mood: 3, positive: '' },
  });
  assert.deepEqual(result, {
    ok: true,
    entries: {
      '2026-03-01': { mood: 1, positive: 'bleibt' },
      '2026-03-02': { mood: -2, positive: 'neu' },
      '2026-03-03': { mood: 3, positive: '' },
      '2026-03-04': { mood: 4, positive: 'anderer Tab' },
    },
  });
  assert.deepEqual(first.load(), result);
});

test('a merge writes once', () => {
  const backend = fakeBackend();
  createStore(backend).mergeEntries({
    '2026-03-01': { mood: 1, positive: '' },
    '2026-03-02': { mood: 2, positive: '' },
  });
  assert.equal(backend.writes, 1);
});

test('merging no entries keeps the stored ones', () => {
  const entries = { '2026-03-01': { mood: 1, positive: '' } };
  const store = createStore(fakeBackend(documentText(entries)));
  assert.deepEqual(store.mergeEntries({}), { ok: true, entries });
  assert.deepEqual(store.load(), { ok: true, entries });
});

const unreadable = [
  ['empty text', '', 'invalid'],
  ['corrupt JSON', '{"version":1,"entries":', 'invalid'],
  ['a wrong shape', '[]', 'invalid'],
  ['one bad entry', documentText({ '2026-03-01': { mood: 99, positive: '' } }), 'invalid'],
  ['a newer version', documentText({}, 2), 'newer-version'],
];

for (const [name, raw, reason] of unreadable) {
  test(`with ${name}, nothing is written and the text stays identical`, () => {
    const backend = fakeBackend(raw);
    const store = createStore(backend);
    const expected = { ok: false, reason };

    assert.deepEqual(store.load(), expected);
    assert.deepEqual(store.saveEntry('2026-03-02', { mood: 0, positive: '' }), expected);
    assert.deepEqual(store.mergeEntries({ '2026-03-02': { mood: 0, positive: '' } }), expected);
    assert.deepEqual(store.mergeEntries({}), expected);
    assert.equal(backend.writes, 0);
    assert.equal(backend.items.get(KEY), raw);
    assert.deepEqual(store.readRaw(), { ok: true, raw });
  });
}

test('data that turns unreadable after loading is not overwritten', () => {
  const backend = fakeBackend();
  const store = createStore(backend);
  store.load();
  backend.items.set(KEY, 'kaputt');

  assert.deepEqual(store.saveEntry('2026-03-01', { mood: 0, positive: '' }), {
    ok: false,
    reason: 'invalid',
  });
  assert.equal(backend.items.get(KEY), 'kaputt');
});

test('readRaw gives null when nothing is stored', () => {
  assert.deepEqual(createStore(fakeBackend()).readRaw(), { ok: true, raw: null });
});

test('an invalid entry is not saved', () => {
  const backend = fakeBackend();
  const store = createStore(backend);
  const expected = { ok: false, reason: 'invalid-entry' };
  const attempts = [
    ['2026-02-29', { mood: 0, positive: '' }],
    ['__proto__', { mood: 0, positive: '' }],
    ['2026-03-01', { mood: 11, positive: '' }],
    ['2026-03-01', { positive: '' }],
    ['2026-03-01', { mood: 0, positive: 'x'.repeat(201) }],
    ['2026-03-01', null],
    ['2026-03-01', undefined],
  ];
  for (const [date, entry] of attempts) {
    assert.deepEqual(store.saveEntry(date, entry), expected);
  }
  assert.equal(backend.writes, 0);
});

test('a merge with one invalid entry writes nothing', () => {
  const raw = documentText({ '2026-03-01': { mood: 1, positive: '' } });
  const backend = fakeBackend(raw);
  const result = createStore(backend).mergeEntries({
    '2026-03-01': { mood: 2, positive: '' },
    '2026-03-02': { mood: 99, positive: '' },
  });
  assert.deepEqual(result, { ok: false, reason: 'invalid-entry' });
  assert.equal(backend.writes, 0);
  assert.equal(backend.items.get(KEY), raw);
});

test('a merge of something that is not an entries object writes nothing', () => {
  const backend = fakeBackend();
  const store = createStore(backend);
  for (const input of [undefined, null, [], 'text', 7]) {
    assert.deepEqual(store.mergeEntries(input), { ok: false, reason: 'invalid-entry' });
  }
  assert.equal(backend.writes, 0);
});

test('a throwing setItem gives write-failed and leaves the stored entries', () => {
  const entries = { '2026-03-01': { mood: 1, positive: 'bleibt' } };
  const raw = documentText(entries);
  const backend = fakeBackend(raw);
  const working = backend.setItem;
  backend.setItem = throwing;
  const store = createStore(backend);
  const expected = { ok: false, reason: 'write-failed' };

  assert.deepEqual(store.saveEntry('2026-03-02', { mood: 2, positive: '' }), expected);
  assert.deepEqual(store.mergeEntries({ '2026-03-01': { mood: 3, positive: '' } }), expected);
  assert.equal(backend.items.get(KEY), raw);
  assert.deepEqual(store.load(), { ok: true, entries });

  // A later successful save does not bring back the failed changes.
  backend.setItem = working;
  assert.deepEqual(store.saveEntry('2026-03-03', { mood: 0, positive: '' }).entries, {
    ...entries,
    '2026-03-03': { mood: 0, positive: '' },
  });
});

const unusableBackends = [
  ['a throwing getItem', { getItem: throwing, setItem: () => assert.fail('must not write') }],
  [
    'a backend whose properties throw on access',
    new Proxy({}, { get: throwing }),
  ],
  ['no backend (undefined)', undefined],
  ['no backend (null)', null],
];

for (const [name, backend] of unusableBackends) {
  test(`${name} gives unavailable without throwing`, () => {
    const store = createStore(backend);
    const expected = { ok: false, reason: 'unavailable' };

    assert.deepEqual(store.load(), expected);
    assert.deepEqual(store.readRaw(), expected);
    assert.deepEqual(store.saveEntry('2026-03-01', { mood: 0, positive: '' }), expected);
    assert.deepEqual(store.mergeEntries({ '2026-03-01': { mood: 0, positive: '' } }), expected);
  });
}

test('removing a day keeps all other days, including ones written elsewhere', () => {
  const backend = fakeBackend();
  const store = createStore(backend);
  store.saveEntry('2026-03-01', { mood: 1, positive: 'weg' });
  createStore(backend).saveEntry('2026-03-02', { mood: 2, positive: 'bleibt' });

  const expected = { ok: true, entries: { '2026-03-02': { mood: 2, positive: 'bleibt' } } };
  assert.deepEqual(store.removeEntry('2026-03-01'), expected);
  assert.deepEqual(createStore(backend).load(), expected);
});

test('removing the last day leaves a valid empty document', () => {
  const backend = fakeBackend(documentText({ '2026-03-01': { mood: 1, positive: '' } }));
  createStore(backend).removeEntry('2026-03-01');
  assert.equal(backend.items.get(KEY), documentText({}));
});

test('removing a day without an entry writes nothing', () => {
  const backend = fakeBackend(documentText({ '2026-03-01': { mood: 1, positive: '' } }));
  const store = createStore(backend);
  for (const date of ['2026-03-02', '__proto__', undefined]) {
    assert.equal(store.removeEntry(date).ok, true);
  }
  assert.equal(backend.writes, 0);
});

test('removing does not overwrite unreadable data, and a failed write keeps the entry', () => {
  const corrupt = fakeBackend('kaputt');
  assert.deepEqual(createStore(corrupt).removeEntry('2026-03-01'), {
    ok: false,
    reason: 'invalid',
  });
  assert.equal(corrupt.items.get(KEY), 'kaputt');

  const raw = documentText({ '2026-03-01': { mood: 1, positive: '' } });
  const full = fakeBackend(raw);
  full.setItem = throwing;
  assert.deepEqual(createStore(full).removeEntry('2026-03-01'), {
    ok: false,
    reason: 'write-failed',
  });
  assert.equal(full.items.get(KEY), raw);
});
