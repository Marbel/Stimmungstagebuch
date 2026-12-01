# Project Status

Last updated: 2026-12-01

## Current state

Version 0.1.0 (MVP) is released on `main`. All MVP items are tested. The app is not hosted yet.

V1 is built on `feature/v1-print-report` and not merged. All V1 items are done and tested. A printout on paper has not been tried.

## Milestones

Details are in [project_spec.md](project_spec.md#5-milestones).

| Milestone | Version | Status |
|---|---|---|
| Specification | n/a | Done (the spec has no open questions) |
| MVP: Record and keep entries | 0.1.0 | Released |
| V1: Print the diagram | 1.0.0 | Done, not yet merged or released |

## Tested

- 75 automated tests pass (`npm test`) and the production build succeeds (`npm run build`).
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

## To verify

- Use on a real smartphone (only a narrow screen was simulated; this needs hosting).
- A printout on a black-and-white printer, to check that the light grid lines are readable.
- Printing in Firefox, Safari or on a smartphone. Only Chromium was tried, and paper settings or fonts may differ elsewhere.

## Next steps

1. Choose a web hosting provider before recording real entries.
2. Commit V1, approve the merge into `main` and release 1.0.0.

## Open decisions

- The spec does not limit a report range. The app currently allows at most 366 days and no end date in the future. Should the spec say so?
- Damaged stored data blocks both saving and importing. Recovery currently means downloading the raw data and clearing the site data in the browser. Should the app offer a confirmed reset?
- Should a single entry be deletable? An entry saved on the wrong date can be changed but not removed.

## Known issues

None.
