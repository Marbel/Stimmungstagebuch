# Changelog

Version history of Therapy Diagram. The format follows [Keep a Changelog](https://keepachangelog.com/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.3.0] - 2026-12-01

### Added

- Weekends are marked in the diagram: gray columns for up to 92 days, and bold, underlined day labels for up to 31 days (checked with PDFs from Chromium, not on paper)

### Changed

- The light grid lines of the chart are slightly darker, so that they show on the gray columns.

## [1.2.0] - 2026-12-01

### Added

- An optional notable event for each day, up to 40 characters. The report shows it below the date: as text for up to 16 days, and as a number with a legend for longer ranges.

### Changed

- Data version 2. Version 1 data and backups are still read. Version 1.1.0 and earlier cannot read version 2.

## [1.1.0] - 2026-12-01

### Added

- Hosting on GitHub Pages at <https://marbel.github.io/Stimmungstagebuch/>, with a workflow that tests, builds and publishes the app
- Deleting a single entry, after a confirmation
- A notice below the title that entries are saved only in this browser on this device, and are not stored online

## [1.0.0] - 2026-12-01

### Added

- V1: a report view for the past 7 days or a custom date range, with a preview on screen
- V1: print layout for A4 landscape in black and white, with the mood chart above the dated list of positive things (checked with PDFs from Chromium and, for a month, in a print preview; not yet on paper)

## [0.1.0] - 2026-12-01

### Added

- Project specification (`project_spec.md`)
- Project guidance, status and changelog documents
- MVP: daily mood value and optional positive thing, with earlier days, in a German interface for PC and smartphone screens
- MVP: list of saved entries, stored in the browser
- MVP: backup export and import, with a confirmation before existing days are overwritten
- MVP: protection against overwriting damaged data or entries changed elsewhere
- Mood scale from -10 (depression) to +10 (manic), entered with a slider
- Vue 3 interface built with Vite, Tailwind CSS and daisyUI, with light and dark themes
