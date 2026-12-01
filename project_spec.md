# Therapy Diagram: Project Specification

Status: Draft, with no open questions.

## 1. Goal

A web app that records a daily mood value, one positive thing and one notable event for that day. The past week or a custom date range can be printed as a diagram, so that the mood trend is visible together with the positive things.

### Platform and language

- The app is opened at a web address.
- The PC is the main device. Smartphone use should be possible, so the layout also works on a small screen.
- PC and smartphone each keep their own entries. A backup file can move entries from one to the other, but there is no automatic synchronization.
- The app and the printout are in **German**, with dates as `DD.MM.YYYY`.

## 2. Daily entry rules

| Field | Rule |
|---|---|
| Date | One entry per calendar day, based on the device's local date |
| Mood value | Required. Whole number from -10 to +10 |
| Positive thing | Optional text, up to 200 characters |
| Notable event | Optional text, up to 40 characters, for something that could explain a better or worse day |

Mood scale: **-10** is depression, **0** is a completely neutral day, **+5** is happy, **+10** is manic. The entry slider shows the values -10, -5, 0, +5 and +10.

- Missed days can be added later.
- Existing entries can be changed.
- Saving a day that already has an entry updates it and never creates a second one.
- A single entry can be deleted from the form that shows its day. The app asks for confirmation first, mentions any unsaved input that would be discarded, and asks again if the entry has changed in the meantime. Other days are not changed. Deleting cannot be undone in the app.

## 3. Data storage and backup

- Entries are saved in the browser's local storage and are available the next time the app is opened.
- There is no server, user account or synchronization between devices.
- The app does not send entry data anywhere.
- A notice below the title, in both views but not on the printout, says that entries are saved only in this browser on this device, and are not stored online or sent to a server.
- **Export:** download all entries as a backup file (JSON), named `therapy-diagram-backup-YYYY-MM-DD.json`.
- **Import:** restore entries from a backup file.
  - The file is checked before anything changes. An invalid file leaves the existing data untouched.
  - Backups of older data versions can be imported. Data version 1 has no notable events.
  - Overwriting replaces the whole day. A backup without an event for that day removes a saved event.
  - If the file contains days that already have entries, the app asks for confirmation before overwriting them.

Known limitations:

- Data is tied to one browser on one device, and to the address the app is opened from.
- The browser separates storage by host name, not by path. All GitHub Pages sites of one account share `<username>.github.io`, so any of them could read or delete the entries. The account that hosts the app should publish no other Pages site there, unless the app gets its own domain.
- Clearing browser data deletes the entries, and some browsers may also remove them automatically. A backup file protects against this.
- Local storage and backup files are not encrypted. Anyone with access to the device, browser profile or file can read them.

## 4. Printed report

- **Range:** the past week (the last 7 days including today) or a custom start and end date, both included.
- **Format:** A4 landscape, readable in black and white. No information depends on color.
- **Layout:**
  1. Header with title and date range
  2. Mood line chart at the top, with the notable events directly below the dates
  3. List of positive things below the chart, identified by date
- **Chart:**
  - X axis: every calendar day in the range
  - Y axis: fixed from -10 to +10, so that printouts can be compared
  - The 0 line is clearly marked as neutral
  - Each recorded day has a visible point
  - A missed day shows as a gap. The line does not connect across it. A recorded day between two missed days still appears as a point.
- **Weekends:** Saturdays and Sundays are marked. Public holidays are not.
  - Up to 92 days: their columns are shaded light gray, from the top of the chart down behind the day labels. The shading does not continue behind event numbers or event texts. Longer ranges have no shading.
  - Up to 31 days: their day labels are also bold and underlined, so that they can be recognized if the gray prints poorly. Longer ranges label only some days, so no label is highlighted.
- **Notable events:** each stands below the date of its day.
  - Up to 16 days: the text itself, wrapped within the width of its day
  - More than 16 days: a number in a box, counted from 1 with the oldest first. Numbers that would overlap move to another row. A legend between the chart and the list gives the text for each number as one running line, which saves height.
- **List:** days without a positive thing are left out of the list. Their mood value still appears in the chart.
- **Typical use:** most printouts cover 1 or 2 weeks, and most positive things are shorter than 50 characters. The layout is designed for this case first.
- **Page length:** a range of up to 1 month should fit on a single page. This includes a notable event on every day, if the texts are short. The text stays complete and at least 8 pt. If a month with unusually long texts does not fit, the list continues onto a second page. For longer ranges, the list can continue onto further pages. An entry in the list is not split across two pages.

## 5. Milestones

### MVP: Record and keep entries

- [x] Enter a mood value and an optional positive thing for today
- [x] Pick an earlier date to add or change its entry
- [x] See a list of saved entries
- [x] Entries are still there after closing and reopening the browser
- [x] Export and import a backup file
- [x] A clear error message appears if saving fails

### V1: Print the diagram

- [x] Choose the past week or a custom date range
- [x] Preview the report on screen
- [x] Print it according to section 4

### After V1

- [x] Record a notable event for a day and show it below the date in the diagram
- [x] Mark weekends in the diagram

## 6. Out of scope for MVP and V1

- User accounts, cloud storage and synchronization
- Password protection and encryption
- Reminders and notifications
- More than one mood value per day
- Statistics beyond the diagram

## 7. Technical approach

- Vue 3 with Vite as the build tool, with no backend
- Tailwind CSS and daisyUI for the design, with light and dark themes that follow the device setting
- Entry rules, storage and backup in plain JavaScript, separate from the interface
- Libraries are bundled with the app, so nothing is loaded from other servers
- Free static web hosting with GitHub Pages. The host only delivers the app, and entries stay in the browser. On a free GitHub account, this needs a public repository.
- A GitHub Actions workflow tests, builds and publishes the app on every push to `main`. Its actions are pinned to a commit.
- The web address should stay the same, because saved entries are tied to it. After a change of address, entries have to be moved with a backup file.
- Chart drawn as SVG, so that it prints sharply
- Printing through the browser's print dialog, which can also save a PDF
- Each entry stored with its date (`YYYY-MM-DD`), mood value, positive thing and notable event
- A version number in the stored data and backup files, so that later format changes can be handled. The current data version is 2. Version 1, without notable events, is still read. Stored version 1 data is rewritten as version 2 at the next save, deletion or import. App versions up to 1.1.0 reject version 2 data as newer and do not overwrite it.

## 8. Open questions

None at the moment.
