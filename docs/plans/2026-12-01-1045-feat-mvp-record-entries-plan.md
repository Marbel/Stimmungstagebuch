---
title: MVP Record and Keep Entries - Plan
type: feat
date: 2026-12-01
origin: project_spec.md
artifact_contract: ce-unified-plan/v1
product_contract_source: project_spec
execution: code
---

# MVP Record and Keep Entries - Plan

## Goal Capsule

- **Objective:** A person can record each day's mood and positive thing on their PC or smartphone, find it again after reopening the browser, and protect it with a backup file.
- **Means:** A static Vue app with the logic, storage and backup rules in plain JavaScript modules (KTD1).
- **Authority:** `project_spec.md` decides product behavior, then `CLAUDE.md` for workflow, then this plan.
- **Execution profile:** One branch, `feature/mvp`, delivered as one change. U1 comes first, U2 to U4 run in parallel on separate files, then U5.
- **Stop conditions:** Stop and ask if a requirement conflicts with the spec, or if a change would send data out of the browser.
- **Finishing:** No commit, merge or push until the user asks.

---

## Product Contract

### Summary

Build the MVP milestone of `project_spec.md`. Printing (V1) and web hosting are not part of this plan.

### Problem Frame

Months of mood history cannot be reliably reconstructed from memory. The first usable version therefore has to keep entries safely before it draws anything.

### Requirements

- R1. A mood value and an optional positive thing can be saved for today, following spec section 2.
- R2. An earlier date can be picked to add or change its entry, and a day never has two entries.
- R3. Saved entries are shown as a list.
- R4. Entries are still there after the browser is closed and reopened.
- R5. Entries can be exported to and imported from a backup file, following spec section 3.
- R6. A failed save shows a clear error message.
- R7. The interface is in German with `DD.MM.YYYY` dates and works on PC and smartphone screens.

### Scope Boundaries

- Printing and the chart belong to V1.
- Choosing a hosting provider is a separate step.
- The other exclusions in spec section 6 apply.
- Deleting an entry is not in the spec and is not built. See Open Questions.

### Open Questions

- Deferred: if the stored data is corrupt, should a confirmed action (offered after the raw download) be allowed to clear it so a backup can be imported? As planned, importing stays blocked and recovery means clearing the browser's site data by hand. This does not block the MVP, but should be decided before real entries are recorded.
- Deferred: should a single entry be deletable? Without this, an entry saved on the wrong date can be changed but not removed.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Vue 3, Vite, Tailwind CSS and daisyUI** (session-settled: user-directed — chosen over plain HTML, CSS and JavaScript without dependencies: the user wants Vue and a more modern design). Libraries are bundled from npm. The rules in `js/` stay plain JavaScript, tested with the test runner built into Node.
- KTD2. **One stored document.** The `localStorage` key `therapy-diagram` holds `{ "version": 1, "entries": { "YYYY-MM-DD": { "mood": 0, "positive": "" } } }`. Using the date as the key makes duplicate days impossible (R2).
- KTD3. **Unreadable data is never overwritten.** If the stored text is corrupt, invalid or from a newer version, saving and importing are blocked, an error is shown, and the raw text can be downloaded.
- KTD4. **Read before every write.** Each save or import reloads the stored document first, so a second open tab cannot erase entries with an old copy. Before saving, the interface also compares the stored entry for that day with the one the form was filled from. If it changed in the meantime, it asks before overwriting.
- KTD5. **All-or-nothing import.** The whole file is validated before anything changes, and the result is written in one step.
- KTD6. **Imported and typed text is only ever shown as text,** never interpreted as HTML.
- KTD7. **No preselected mood.** A new day has no mood from -10 to +10 selected, so a neutral 0 is never saved by accident.

### Assumptions

These are choices made during planning that the user has not confirmed.

- Future dates cannot be saved. Only the interface enforces this for new input. Stored data and backups never depend on the current date.
- Changing the date with unsaved input asks before discarding it.
- Cancelling the import confirmation changes nothing at all, including days that are new.
- Positive things are single-line, with surrounding spaces removed. The 200-character limit counts as the browser's `maxlength` does.
- The list shows the newest day first, and selecting an item opens it for editing.
- Local testing uses the address `http://localhost:8000`. Saved data is tied to that address.

### Module Contract

U2, U3 and U4 build against these interfaces, which U1 defines.

| Module | Interface |
|---|---|
| `js/dates.js` | `toIsoDate(date)`, `todayIso()`, `isValidIsoDate(text)`, `formatGerman(iso)` |
| `js/entries.js` | `DATA_VERSION`, `MOOD_MIN`, `MOOD_MAX`, `MAX_POSITIVE_LENGTH`, `normalizePositive(text)`, `validateEntry(date, entry)`, `parseDocument(text)` |
| `js/storage.js` | `createStore(backend)` returning `load()`, `saveEntry(date, entry)`, `mergeEntries(entries)`, `readRaw()` |
| `js/backup.js` | `backupFileName(todayIso)`, `serializeBackup(entries)`, `parseBackup(text)`, `findConflicts(current, incoming)` |

- `parseDocument` and `parseBackup` return `{ ok: true, entries }` or `{ ok: false, reason }`, where `reason` is `invalid` or `newer-version`.
- `entries` is always an object keyed by `YYYY-MM-DD` with `{ mood, positive }` values.
- `validateEntry` returns a boolean and does not depend on the current date.
- `load`, `saveEntry` and `mergeEntries` never throw. They return `{ ok: true, entries }` or `{ ok: false, reason }`, where `reason` is `invalid`, `newer-version`, `unavailable` or `write-failed`. `saveEntry` and `mergeEntries` can also return `invalid-entry`. In a merge, incoming days replace stored ones and all other days are kept.
- `readRaw` returns `{ ok: true, raw }`, where `raw` is the unparsed stored text or `null`, even if that text is corrupt. If reading throws, it returns `{ ok: false, reason: 'unavailable' }`.
- `serializeBackup` returns the JSON text of `{ version, entries }`.
- `findConflicts` returns a sorted array of the dates present in both arguments.
- `backend` has the `getItem` and `setItem` methods of `localStorage` and is passed in so tests can replace it.

---

## Implementation Units

### U1. Shared logic and project skeleton

- **Goal:** Fix the data rules and interfaces that the parallel units rely on.
- **Requirements:** R1, R2, R7
- **Dependencies:** none
- **Files:** `package.json`, `js/dates.js`, `js/entries.js`, `tests/dates.test.js`, `tests/entries.test.js`
- **Approach:** `package.json` only declares the module type and the test script. Stored documents and backups share the parser in `js/entries.js`.
- **Test scenarios:**
  - A local time just after midnight gives that local day, not the previous UTC day.
  - `2026-02-29` and `2026-13-01` are invalid, and `2028-02-29` is valid.
  - Moods -10, 0 and 10 are accepted. -11, 11, 1.5, `"3"` and a missing value are rejected.
  - A positive thing of 200 characters is accepted and 201 is rejected. An empty one is accepted.
  - A document containing a date later than today parses successfully.
  - Corrupt JSON, a wrong shape or one bad entry gives `invalid`. A higher version gives `newer-version`.
- **Verification:** The tests pass.

### U2. Storage

- **Goal:** Keep entries safely in the browser.
- **Requirements:** R2, R4, R6, per KTD2 to KTD4
- **Dependencies:** U1
- **Files:** `js/storage.js`, `tests/storage.test.js`
- **Test scenarios:**
  - An empty backend loads as no entries.
  - Saving the same date twice leaves one entry with the newer content.
  - A save keeps an entry that another store instance wrote after this one loaded.
  - With corrupt or newer-version data, save and merge fail and the stored text stays identical.
  - A throwing `setItem` gives `write-failed`, and a throwing `getItem` gives `unavailable`.
  - A merge with one invalid entry writes nothing and gives `invalid-entry`.
  - `readRaw` returns corrupt text unchanged.
- **Verification:** The tests pass.

### U3. Backup

- **Goal:** Create and check backup files.
- **Requirements:** R5, per KTD5
- **Dependencies:** U1
- **Files:** `js/backup.js`, `tests/backup.test.js`
- **Test scenarios:**
  - The file for `2026-12-01` is named `therapy-diagram-backup-2026-12-01.json`.
  - Exported entries, including umlauts and quotes, parse back unchanged.
  - Non-JSON, unrelated JSON, one bad entry and a newer version are rejected with the matching reason.
  - A file starting with a byte-order mark is accepted.
  - Every day that exists on both sides is a conflict, per spec section 3.
- **Verification:** The tests pass.

### U4. Interface

- **Goal:** The German page for entering, listing, exporting and importing.
- **Requirements:** R1 to R7, per KTD3, KTD4, KTD6, KTD7
- **Dependencies:** U1. Built against the Module Contract while U2 and U3 are in progress.
- **Files:** `index.html`, `vite.config.js`, `src/main.js`, `src/styles.css`, `src/useJournal.js`, `src/App.vue`, `src/components/`, `tests/useJournal.test.js`
- **Approach:** The date field starts on today. Choosing a date with an entry fills the form with it. A failed save or import keeps the typed input and shows a message for its reason. If saving is blocked or fails, the raw data or current input must not be lost.
  - A successful save or import shows a short German confirmation. The save message names the date.
  - After an import, a form without unsaved input is refilled from storage. A form with unsaved input keeps it, and KTD4's check applies on save.
  - When the page regains focus on a new day, a form without unsaved input that showed the old today moves to the new day. With unsaved input, saving first asks to confirm the date. The same check runs on save.
- **Test scenarios:** Checked in the browser in U5.
  - Save today, reload, and the entry is still listed and in the form.
  - Add an earlier day, change it, and the list still has one item for that day.
  - Saving without a mood shows a message and stores nothing.
  - Text such as `<img src=x onerror=alert(1)>` is displayed literally.
  - With two tabs open, saving over an entry the other tab changed asks first.
  - After importing a backup that changes the selected day, the form shows the imported values.
  - Importing an invalid file shows an error and changes nothing.
  - A conflicting import asks first, and cancelling changes nothing.
  - With corrupt stored data, an error appears, saving is blocked and the raw data can be downloaded.
  - At 375 px width there is no horizontal scrolling and every mood value can be selected.
- **Verification:** The page has no console errors.

### U5. Integration and documentation

- **Goal:** Prove the parts work together and record the result.
- **Requirements:** R1 to R7
- **Dependencies:** U2, U3, U4
- **Files:** `.claude/launch.json`, `project_spec.md`, `project_status.md`, `changelog.md`, `CLAUDE.md`
- **Approach:** Run all tests and the U4 browser scenarios with made-up entries. Review the code. Then update the documents as `CLAUDE.md` describes, adding the run and test commands.
- **Test expectation:** none beyond the checks above, since this unit adds no behavior.
- **Verification:** Documents state only what was tested.

---

## Verification Contract

| Check | How | Applies to |
|---|---|---|
| Logic tests | `node --test` from the repository root | U1 to U3 |
| Browser scenarios | Run `npm run dev` and run the U4 scenarios | U4, U5 |
| Production build | `npm run build` succeeds | U4, U5 |
| No data leaves the browser | The page loads only its own files | U5 |

## Definition of Done

- All logic tests and browser scenarios pass, and anything that could not be tested is named.
- Spec MVP items are ticked only when tested.
- No abandoned code or real mood data is left in the working tree.
- `project_status.md`, `changelog.md` and `CLAUDE.md` are current.
- Changes stay uncommitted on `feature/mvp` until the user asks.
