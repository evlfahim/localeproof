# LocaleProof

Local-first i18n proof tool: ties every translation key to code usage, diffs locales, flags stale/unused keys, and proposes edits — with a VS Code plugin as the thin UI layer over a standalone CLI.

No network, no accounts, no paid service: all data stays in your repo.

## Workspace layout

- `packages/localeproof-core` — engine (zero VS Code imports): scanner, parsers, coverage/diff, suggestions, edits, dashboard, reports
- `packages/localeproof-cli` — CLI (`localeproof`)
- `packages/localeproof-vscode` — VS Code extension (thin UI over core)
- `fixtures/sample-project` — sample fixture project

## Install

Requires Node.js 18+ (developed on Node 22).

```sh
npm install
npm run build
```

This installs the workspace and builds all three packages. The CLI is linked as the `localeproof` bin (`packages/localeproof-cli/dist/cli.js`); you can also run it directly with `node packages/localeproof-cli/dist/cli.js`.

## Run the CLI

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

## Run the VS Code extension

The extension lives in `packages/localeproof-vscode` and imports `localeproof-core` (zero VS Code imports in the engine). It provides:

- Sidebar tree (`LocaleProof` view): Locales (with per-locale coverage % and missing/unused issues), Keys (with usages), Issues (missing/unused/placeholder-mismatch)
- Hover provider on `t('key')` / `i18n.t('key')` / `$t('key')` calls: per-locale values + usages
- Diagnostics: missing-in-locale warnings on usages, placeholder-mismatch info, unused-key hints on locale files
- Code actions on key calls: Copy key, Edit key, Apply suggestion (fallback/expansion/untranslated)
- Commands: `localeproof.refresh`, `localeproof.copyKey`, `localeproof.editKey`, `localeproof.suggestKey`

Build and test:

```sh
npm run build --workspace=localeproof-vscode
npm test --workspace=localeproof-vscode
```

To run inside VS Code, open the repo and press F5 (Extension Development Host) or install the packaged extension. The extension activates on `onView:localeproof.tree` and on TypeScript/JavaScript files.

## Core / UI split (how to turn it into a plugin)

The engine is a standalone npm package, `localeproof-core`, with **zero VS Code imports**. The CLI and the VS Code extension are thin UI layers over it:

- `localeproof-core` exports `analyzeProject`, `scanSources`, `discoverLocales`, `parseLocaleFile`, `extractPlaceholders`, `toJson`, `toMarkdown`, `suggestForKey`, `suggestForReport`, `updateLocaleValue`, `findLocaleFile`, `renderDashboard`, and `CORE_VERSION`.
- `localeproof-cli` (commander) imports core and prints/writes results.
- `localeproof-vscode` imports core and renders the sidebar tree, hover, diagnostics, and code actions.

The extension declares `localeproof-core` as a regular npm dependency (`"localeproof-core": "0.1.0"`). In the workspace, npm links it via the `workspaces` field (`node_modules/localeproof-core` -> `packages/localeproof-core`); for a packaged `.vsix`, run `npm install --omit=dev` (or `vsce package` with bundling) so the dependency is present.

Offline verification (no network):

```sh
npm run build --workspace=localeproof-vscode
npm test --workspace=localeproof-vscode
node -e "const m=require('./packages/localeproof-vscode/dist/extension.js'); console.log(m.CORE_VERSION)"
```

The last command prints the core version and confirms the compiled extension loads its `localeproof-core` dependency without network access (the `vscode` module is provided by the host at runtime; in tests it is mocked).

## Extending parsers

Locale discovery and parsing live in `packages/localeproof-core/src/parsers.ts`:

- `discoverLocales(rootDir, options)` scans `options.dirs` (default `['locales', 'i18n', 'lang', 'translations']`) for files with `options.extensions` (default `['.json', '.jsonc', '.properties']`).
- `parseLocaleFile(file)` dispatches on extension: `.json` -> `parseJson`, `.jsonc` -> `parseJsonc`, `.properties` -> `parseProperties`.
- `localeFromFilename(file)` derives the locale name from the file basename.

To add a new format (e.g. ARB, YAML, XML):

1. Add a new `LocaleFormat` value and a `parseXxx(text): Record<string, string>` function in `parsers.ts`.
2. Extend `parseLocaleFile` to dispatch on the new extension.
3. Add the extension to the `DEFAULT_EXTS` list (or pass `extensions` via `DiscoverOptions`).
4. If the format needs a custom editor/writer, extend `updateLocaleValue` in `edit.ts` (it currently handles JSON/JSONC and `.properties`).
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
