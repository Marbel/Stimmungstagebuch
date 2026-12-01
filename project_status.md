# Project Status

Last updated: 2026-12-01

## Current state

Version 1.3.0 is released on `main`. It marks weekends in the diagram. All MVP and V1 items are done and tested. A printout on paper has not been tried. Version 1.2.0 added the notable event and is released and published. Version 1.1.0 adds deleting a single entry and a notice about local storage, and is the first release since the app was published online (see [changelog.md](changelog.md)).

The app is published at <https://marbel.github.io/Stimmungstagebuch/>.

## Milestones

Details are in [project_spec.md](project_spec.md#5-milestones).

| Milestone | Version | Status |
|---|---|---|
| Specification | n/a | Done (the spec has no open questions) |
| MVP: Record and keep entries | 0.1.0 | Released |
| V1: Print the diagram | 1.0.0 | Released |

## Tested

- 99 automated tests pass (`npm test`) and the production build succeeds (`npm run build`).
- The MVP checks below were made for version 0.1.0.
- In the built-in browser with made-up entries: saving, reloading the page, earlier days, typing a date, unsaved-input and changed-entry warnings (with simulated answers, before the app had its own dialog), invalid and cancelled imports, damaged stored data, a failed save, HTML shown as plain text, and a 375 px wide screen. The page loaded nothing from other servers.
- The midnight change is covered by automated tests only.
- Fixed: the date could not be changed with unsaved input, because the built-in browser blocks browser pop-ups. Warnings now use a dialog inside the app. In the built-in browser, cancelling and discarding on a date change work. The user confirmed that changing the date works now. The overwrite and import questions in the new dialog are covered by automated tests only.
- The mood slider (-10 to +10), in the browser: choosing 0, arrow keys, the plus button, the labels at -10, +5 and +10, and a 375 px wide screen. It was not tried on a touchscreen.

- Checked by the user, as reported on 2026-12-01: entries remain after closing and reopening the browser, and backup export and import work.

V1, in Chromium through Playwright with made-up entries, in a temporary browser profile:

- Print layout as PDF (print styles and the A4 landscape page size set by the app). One page: 7 days, including seven entries of 200 characters; 14 days with entries of up to 100 characters; 31 days with entries of up to 55 characters; a range without entries. The fullest of these pages used 184 of the 190 mm available.
- Two pages, as the spec allows for unusually long texts: 31 days with entries of 100 or 200 characters. 90 days took three pages. In the 200-character and 90-day PDFs, which were checked by eye, no entry was split across pages.
- Missed days show as gaps, and a single recorded day between them as a point. With a dark device theme, the PDF of a week was still black on white.
- Range errors (wrong order, future end, empty date, more than 366 days), a one-day range, the note about unsaved input, keeping that input when switching views, an entry changed in storage before printing, damaged stored data, HTML shown as plain text, and a 375 px wide screen. There were no console errors, and the pages of the layout check loaded nothing from other servers.
- The "Drucken" button was checked in Playwright with `window.print` replaced by a counter.
- In the built-in browser with made-up entries for one week: the preview rendered with no console errors. Clicking "Drucken" fired the browser's `beforeprint` and `afterprint` events straight away. The screenshots could not show system windows, but the user confirmed on 2026-12-01 that the print dialog appeared. The page count of this week's preview was not reported.
- On screen in the built-in browser, with made-up entries for 01.11.2026 to 01.12.2026 (25 of 31 days recorded): all 25 points matched the stored values, the six missed days were gaps, a single day between two of them was a point, and the list showed the 21 days with text at 11 pt. The report content was 168.9 mm high, within the 190 mm of a page. There were no console errors.
- Checked by the user, as reported on 2026-12-01: the print preview showed the month report on one A4 landscape page.

Local-storage notice, before publishing, on 2026-12-01:

- The 75 tests and the build pass. In Chromium through Playwright against the dev server, the notice was checked by eye in the entry view at 1100 px and 375 px wide, with no horizontal scrolling at 375 px. It is hidden with print styles. The one console error was the missing site icon (`favicon.ico`). The report view and the dark theme were not checked with the notice.

Deleting a single entry, before publishing, on 2026-12-01:

- 84 automated tests pass, including 9 for deleting, and the build succeeds.
- In the built-in browser with the dark theme: a made-up entry was added for an empty day, and the delete button appeared only once it was saved. The dialog had the focus on "Abbrechen", and Enter right after opening it kept the entry. Confirming deleted only that entry, left the three other test entries unchanged and showed a message. There were no console errors. At 375 px the button fit without horizontal scrolling. The local-storage notice also showed in the dark theme.
- Covered by automated tests only: unsaved input, an entry changed or deleted elsewhere, a failed write and unreadable data. The button was not checked in the light theme.

Deployment workflow, on this computer only:

- The workflow file parses as YAML. A clean copy of the last commit passed `npm ci --ignore-scripts`, all 75 tests and the build, on Windows with Node 26. The workflow uses Linux and Node 24.
- The built `index.html` refers to its files with relative paths, so the app can be served from a subfolder.

On GitHub, on 2026-12-01:

- The first workflow run succeeded: install, tests and build on Linux with Node 24, then publishing.
- The published app, in a temporary Chromium profile with a made-up entry: it loaded, started empty, kept the entry after a reload, offered a backup export under the expected name (the file was not opened), showed the entry in the report and produced a one-page PDF. The page's requests went only to its own address. The one console error was a 404, probably for the missing site icon.

- After the notice and deletion were merged into `main`, all 84 tests and the build passed on this computer. The workflow run for that push also succeeded.
- The published app after that run, in Playwright's browser with a made-up entry: it started empty, showed the notice, saved the entry and deleted it after the confirmation. The loaded resources all came from its own address. The one console error was a 404 for `favicon.ico`.

Notable event, before the release, on 2026-12-01:

- The 97 tests and the build pass. They include reading version 1 data and backups.
- In Chromium through Playwright against the dev server, in a temporary browser context with made-up entries: loading version 1 data left the stored text unchanged, and the first save rewrote it as version 2. The event was saved without surrounding spaces. The entry view fit a 375 px wide screen. There were no console errors.
- Report PDFs on one page: 7 and 14 days with an event every day; 31 days with 0, 4, 8, 12, 16 or 31 short events and a positive thing of up to 45 characters every day. The fullest used 186.7 of the 190 mm. 90 days took two pages and 366 days six.
- Checked by eye: a 31-day and a 90-day report. With very long or wide event texts on every day, an earlier layout of the legend wrapped them completely; a month like that can need a second page. This case was not measured again with the final legend.
- In Claude's built-in browser with the dark theme and three earlier made-up version 1 entries: they loaded, and saving a fourth day with an event converted the data to version 2 with the earlier moods and texts unchanged. Typed text stopped at 40 characters. The event appeared below its date in the week report, and as a number with a legend for 01.11.2026 to 01.12.2026. The entry was still there after a reload, there were no console errors and nothing loaded from other servers. The original stored data was restored afterwards.
- Not checked before the release: a printout on paper and the published app.

Release 1.2.0, on 2026-12-01:

- Before the push, the 97 tests and the build passed on this computer. The workflow run for the release succeeded: install, tests, build and publishing.
- The published app after that run, in a temporary Playwright browser context with a made-up entry: it started empty, showed the event field, saved the entry as version 2 and kept it after a reload. The report showed the event, and its PDF had one page. The page's requests went only to its own address. The one console error was a 404 for `favicon.ico`. Opening version 1 data and importing a backup were not tried on the published app.

Reported by the user on 2026-12-01, after the release:

- The question of the web address, with the browser storage shared with another Pages site, is resolved. How it was resolved was not stated.
- The check of the published app in a normal browser and on a smartphone, which was to include printing and backup import, is resolved. Details were not reported.

Weekend marking, before committing, on 2026-12-01:

- The 99 tests and the build pass.
- In Chromium through Playwright against the dev server, in a temporary browser context with made-up entries, for ranges of 7, 14, 16, 17, 31, 32, 92 and 93 days ending on 01.12.2026: shading appeared up to 92 days and not at 93, and highlighted labels up to 31 days and not at 32. Ranges up to 32 days gave one-page PDFs, and 92 and 93 days two pages. There were no console errors.
- Checked by eye: the 14-day and 31-day PDFs and a screenshot of the 92-day report. The chart has the same size as before. The earlier page-length cases were not measured again.

Release 1.3.0, on 2026-12-01:

- Before the push, the 99 tests and the build passed on this computer. The workflow run for the release succeeded.
- The published app after that run, in a temporary Playwright browser context with made-up entries for 31 days: it started empty, and the report of the past 7 days had two shaded columns, two highlighted labels and a one-page PDF. The PDF was not checked by eye, and longer ranges were not tried on the published app. The page's requests went only to its own address. The one console error was a 404 for `favicon.ico`.

## To verify

- The weekend shading and the darker grid lines on a black-and-white printer.
- A printout on a black-and-white printer, to check that the light grid lines are readable.
- A printout of the notable event on paper.
- Printing in Firefox, Safari or on a smartphone. Only Chromium was tried, and paper settings or fonts may differ elsewhere.

## Next steps

None planned. Data saved with version 1.2.0 cannot be read by version 1.1.0 or earlier.

## Open decisions

- The spec does not limit a report range. The app currently allows at most 366 days and no end date in the future. Should the spec say so?
- Damaged stored data blocks both saving and importing. Recovery currently means downloading the raw data and clearing the site data in the browser. Should the app offer a confirmed reset?

## Known issues

- The site has no icon, so the browser logs a 404 for `favicon.ico`.
