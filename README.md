# LocaleProof

Local-first i18n proof tool: ties every translation key to its code usage, diffs locales, flags stale/unused keys, and proposes edits — with a VS Code plugin as the thin UI layer over a standalone CLI.

![Desktop dashboard](docs/screenshots/desktop.png)

![Mobile dashboard](docs/screenshots/mobile.png)

No network, no accounts, no paid service: all data stays in your repo.

## Why LocaleProof

| Tool | What it does | What LocaleProof adds |
| --- | --- | --- |
| Sherlock | Inline key-to-code decorations | Key-to-file/line index, stale-key detection, locale diffs |
| l10n-dev | Localization helper | Fully local, no paid service, with diffs and proposed edits instead of one-shot AI translation |
| i18ntk Workbench | Diagnostics for i18n | One-click copy/edit and proposed-edit workflows on top of diagnostics |
| vscode-extension-i18n-helper | Hover details | Full locale diffs and stale-key flagging beyond hover |

## Features

- Scan source code for `t()` / `i18n.t()` / `$t()` calls and build a key-to-file/line index
- Parse locale files (JSON/JSONC, .properties) and cross-check key coverage across locales
- Locale diff view: per-key side-by-side comparison with missing/extra/stale flags
- Stale key detection: keys never referenced in code, and code keys missing from locales
- Placeholder/ICU mismatch detection across locales
- One-click copy of a key's value or all locales to clipboard
- One-click edit of a locale value inline, with proposed-edit suggestions (untranslated fallback, expansion risk)
- CLI report (JSON/Markdown): coverage %, missing, unused, mismatches
- Local-first: no network, no accounts, all data stays in the repo
- VS Code plugin: sidebar tree, hover, diagnostics, code actions — thin UI over the core engine

## Install

Requires Node.js 18+ (developed on Node 22).

```sh
npm install
npm run build
```

This installs the workspace and builds all three packages. The CLI is linked as the `localeproof` bin (`packages/localeproof-cli/dist/cli.js`); you can also run it directly with `node packages/localeproof-cli/dist/cli.js`.

## Run

```sh
node packages/localeproof-cli/dist/cli.js scan -d fixtures/sample-project
node packages/localeproof-cli/dist/cli.js diff greeting.hello -d fixtures/sample-project
node packages/localeproof-cli/dist/cli.js report -d fixtures/sample-project -f md -o report.md
node packages/localeproof-cli/dist/cli.js report -d fixtures/sample-project -f json
```

Commands:

- `scan` — health summary: per-locale coverage, missing/unused/mismatched keys
- `diff <key>` — per-locale values, usages, placeholder mismatch for one key
- `report` — Markdown (default) or JSON report to stdout or `-o <file>`
- `copy <key>` — copy a key's value (or all locales) to clipboard
- `suggest <key>` — proposed-edit suggestions (fallback, expansion risk, untranslated)
- `edit <key> -l <locale>` — edit a locale value via stdin (`--stdin`), `$EDITOR`, or interactive prompt
- `dashboard` — write a self-contained static HTML dashboard (`-o <file>`, default `localeproof-dashboard.html`) with per-locale coverage, key diff view, and one-click copy buttons

## Tests

```sh
npm test
npm run lint
npm run check:fixture
```

The fixture check regenerates the expected report for `fixtures/sample-project` and fails if it differs.

## VS Code extension

The extension lives in `packages/localeproof-vscode` and imports `localeproof-core` (zero VS Code imports in the engine). It provides:

- Sidebar tree (`LocaleProof` view): Locales, Keys, Issues
- Hover provider on key calls: per-locale values + usages
- Diagnostics: missing-in-locale warnings, placeholder-mismatch info, unused-key hints
- Code actions on key calls: Copy key, Edit key, Apply suggestion
- Commands: `localeproof.refresh`, `localeproof.copyKey`, `localeproof.editKey`, `localeproof.suggestKey`

Build and test:

```sh
npm run build --workspace=localeproof-vscode
npm test --workspace=localeproof-vscode
```

To run inside VS Code, open the repo and press F5 (Extension Development Host) or install the packaged extension.

## How it becomes a plugin

The engine is a standalone npm package, `localeproof-core`, with **zero VS Code imports**. The CLI and the VS Code extension are thin UI layers over it:

- `localeproof-core` exports `analyzeProject`, `scanSources`, `discoverLocales`, `parseLocaleFile`, `extractPlaceholders`, `toJson`, `toMarkdown`, `suggestForKey`, `suggestForReport`, `updateLocaleValue`, `findLocaleFile`, `renderDashboard`, and `CORE_VERSION`.
- `localeproof-cli` (commander) imports core and prints/writes results.
- `localeproof-vscode` imports core and renders the sidebar tree, hover, diagnostics, and code actions.

The extension declares `localeproof-core` as a regular npm dependency. In the workspace, npm links it via the `workspaces` field; for a packaged `.vsix`, run `npm install --omit=dev` (or `vsce package` with bundling) so the dependency is present.

Offline verification (no network):

```sh
npm run build --workspace=localeproof-vscode
npm test --workspace=localeproof-vscode
node scripts/verify-offline.mjs
```

## Extending parsers

Locale discovery and parsing live in `packages/localeproof-core/src/parsers.ts`:

- `discoverLocales(rootDir, options)` scans `options.dirs` (default `['locales', 'i18n', 'lang', 'translations']`) for files with `options.extensions` (default `['.json', '.jsonc', '.properties']`).
- `parseLocaleFile(file)` dispatches on extension: `.json` -> `parseJson`, `.jsonc` -> `parseJsonc`, `.properties` -> `parseProperties`.
- `localeFromFilename(file)` derives the locale name from the file basename.

To add a new format (e.g. ARB, YAML, XML):

1. Add a new `LocaleFormat` value and a `parseXxx(text): Record<string, string>` function in `parsers.ts`.
2. Extend `parseLocaleFile` to dispatch on the new extension.
3. Add the extension to the `DEFAULT_EXTS` list (or pass `extensions` via `DiscoverOptions`).
4. If the format needs a custom editor/writer, extend `updateLocaleValue` in `edit.ts`.
5. Add unit tests in `parsers.test.ts` and wire the fixture check if you add a fixture.

The scanner (`scanner.ts`) is intentionally regex-lite: it matches `t('key')`, `i18n.t('key')`, `$t('key')`, etc. To support more call shapes, extend the `CALL_RE` regex and `extractKeysFromSource`.

## CI

GitHub Actions workflow at `.github/workflows/ci.yml` runs on push/PR: `npm ci`, `npm run build`, `npm run lint`, `npm test`, and `npm run check:fixture`.

## Sample fixture project

`fixtures/sample-project` is a tiny project with `src/app.ts` (two `t()` calls), `locales/en.json` (with an unused key) and `locales/de.json` (missing one key). `fixtures/sample-project/expected-report.md` is the expected `report` output; `npm run check:fixture` regenerates the actual report and fails if it differs.

## Development

```sh
npm run build
npm test
npm run lint
npm run check:fixture
```
