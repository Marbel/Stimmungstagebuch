# Project Status

Last updated: 2026-12-01

## Current state

The MVP is built on the branch `feature/mvp`. It is committed there but not yet merged, and two milestone items still need a manual check.

## Milestones

Details are in [project_spec.md](project_spec.md#5-milestones).

| Milestone | Version | Status |
|---|---|---|
| Specification | n/a | Done (the spec has no open questions) |
| MVP: Record and keep entries | 0.1.0 | Built, manual checks pending |
| V1: Print the diagram | 1.0.0 | Not started |

## Tested

- 63 automated tests pass (`npm test`) and the production build succeeds (`npm run build`).
- In the built-in browser with made-up entries: saving, reloading the page, earlier days, typing a date, unsaved-input and changed-entry warnings (with simulated answers, before the app had its own dialog), invalid and cancelled imports, damaged stored data, a failed save, HTML shown as plain text, and a 375 px wide screen. The page loaded nothing from other servers.
- The midnight change is covered by automated tests only.
- Fixed: the date could not be changed with unsaved input, because the built-in browser blocks browser pop-ups. Warnings now use a dialog inside the app. In the built-in browser, cancelling and discarding on a date change work. The user confirmed that changing the date works now. The overwrite and import questions in the new dialog are covered by automated tests only.
- The mood slider (-10 to +10), in the browser: choosing 0, arrow keys, the plus button, the labels at -10, +5 and +10, and a 375 px wide screen. It was not tried on a touchscreen.

## To verify

- Entries are still there after closing and reopening the browser. A test entry survived closing its tab and opening a new one in the built-in browser, but the browser itself was not restarted.
- Export and import with a real download and the real file chooser. The earlier test captured the file contents and supplied the import file by script. In a later real click on export, no file appeared in the Downloads folder; the built-in browser may not save downloads, so check this in a normal browser.
- Use on a real smartphone (only a narrow screen was simulated; this needs hosting).
- The print layout fits on one page for typical ranges and for a month (V1, in a real print preview).

## Next steps

1. Do the manual checks above.
2. After approval, merge `feature/mvp` into `main`.
3. Choose a web hosting provider before recording real entries.

## Open decisions

- Damaged stored data blocks both saving and importing. Recovery currently means downloading the raw data and clearing the site data in the browser. Should the app offer a confirmed reset?
- Should a single entry be deletable? An entry saved on the wrong date can be changed but not removed.

## Known issues

None.
