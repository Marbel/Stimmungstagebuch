# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

Therapy Diagram is a web app that records a daily mood value (-10 to +10), an optional positive thing and an optional notable event, and prints them as a diagram.

## Documentation

| File | Contents |
|---|---|
| [project_spec.md](project_spec.md) | Requirements: entry rules, storage and backup, printed report, milestones, technical approach |
| [project_status.md](project_status.md) | Actual progress, current work and next steps |
| [changelog.md](changelog.md) | Version history |
| [brainstorm.md](brainstorm.md) | The original idea, kept as a historical record |

- Read `project_spec.md` and `project_status.md` before starting work.
- `project_spec.md` is the source of truth for requirements. Link to it instead of repeating its contents elsewhere.
- If a request conflicts with the spec or the spec does not cover it, ask. Update the spec once the decision is made.

## Key constraints

- Vue 3 with Vite, styled with Tailwind CSS and daisyUI. There is no backend. External libraries and design frameworks are allowed to make the interface modern.
- Install libraries through npm so they are bundled with the app. Do not load scripts, styles or fonts from other servers: any script on the page can read the entries.
- Entry data stays in the browser. Do not add anything that sends it elsewhere, including analytics or external services.
- The app and the printout are in German, with dates as `DD.MM.YYYY`. Code, comments, commit messages and documentation are in English.
- Dates are local calendar days stored as `YYYY-MM-DD`. Do not derive them from `toISOString()`, which uses UTC and can return the wrong day.
- Never lose or silently overwrite saved entries. A change to the stored data format needs a new data version number and a way to read older data and backups.
- Mood data is sensitive health data. Use only made-up entries for testing, and never commit real entries or backup files.

## Commands

| Task | Command |
|---|---|
| Install dependencies | `npm install` |
| Run the app at `http://localhost:8000` | `npm run dev` |
| Run the tests | `npm test` |
| Build for hosting (output in `dist/`) | `npm run build` |

Saved entries are tied to the address, so keep the port fixed.

## Testing in a browser

- Claude Code's built-in browser can be used to run and check the app. Start the dev server with the `therapy-diagram` configuration in `.claude/launch.json`.
- The built-in browser may keep data between sessions. Use only made-up entries, and do not overwrite or delete entries that were there before the test.

## Structure

- `js/`: entry rules, storage, backup and report data in plain JavaScript, with no Vue
- `src/useJournal.js`: form state and the rules that protect saved entries
- `src/App.vue` and `src/components/`: the interface
- `tests/`: tests for the Node test runner
- `.github/workflows/deploy.yml`: tests, builds and publishes the app to GitHub Pages

## Git workflow

- `main` holds working code only.
- Pushing `main` to GitHub publishes the app on the public website.
- Develop each new feature or fix on its own branch, created from an up-to-date `main`:
  - `feature/<short-name>` for new functionality
  - `fix/<short-name>` for bug fixes
  - `docs/<short-name>` for changes to documentation only
- Keep commits small, with a message that says what changed.
- Merge into `main` only after the change has been tested in a browser and the user has approved the merge.
- Commit, push and merge only when the user asks.

## Keeping documentation current

Update the documentation after each major milestone and each major addition. Do this on the same branch as the change, so that code and documentation are merged together.

| File | When to update |
|---|---|
| `project_status.md` | After each major addition or milestone: progress, next steps, known issues and the date |
| `changelog.md` | For each major addition: add it under `Unreleased`. When a version is finished, move those items under a version number and date. |
| `project_spec.md` | When requirements or technical decisions change. Tick milestone items once they are done and tested. |
| `CLAUDE.md` | When the workflow, constraints or project structure change, including new commands to run or test the app |

Record only what is true. An item is done once it has been tested, and anything untested is marked as such.

## Versioning

Versions follow [Semantic Versioning](https://semver.org/). The MVP milestone is `0.1.0` and the V1 milestone is `1.0.0`. Tag each released version on `main` as `vX.Y.Z`.
