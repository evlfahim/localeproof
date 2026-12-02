# LocaleProof

Local-first i18n proof tool: ties every translation key to code usage, diffs locales, flags stale/unused keys.

## Workspace layout

- `packages/localeproof-core` — engine (zero VS Code imports)
- `packages/localeproof-cli` — CLI (`localeproof`)
- `packages/localeproof-vscode` — VS Code extension (thin UI over core)
- `fixtures/sample-project` — sample fixture project

## Develop

```sh
npm install
npm run build
npm test
```

## Run CLI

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

## VS Code extension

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

### Wiring to localeproof-core

The extension declares `localeproof-core` as a regular npm dependency (`"localeproof-core": "0.1.0"`) and imports it in `src/extension.ts` (`analyzeProject`, `suggestForKey`, `updateLocaleValue`, `findLocaleFile`, `CORE_VERSION`). The engine has zero VS Code imports, so the same package powers the CLI and the extension. In the workspace, npm links it via the `workspaces` field (`node_modules/localeproof-core` -> `packages/localeproof-core`); for a packaged `.vsix`, run `npm install --omit=dev` (or `vsce package` with bundling) so the dependency is present.

Offline verification (no network):

```sh
npm run build --workspace=localeproof-vscode
npm test --workspace=localeproof-vscode
node -e "const m=require('./packages/localeproof-vscode/dist/extension.js'); console.log(m.CORE_VERSION)"
```

The last command prints the core version and confirms the compiled extension loads its `localeproof-core` dependency without network access (the `vscode` module is provided by the host at runtime; in tests it is mocked).

## CI

GitHub Actions workflow at `.github/workflows/ci.yml` runs on push/PR: `npm ci`, `npm run build`, `npm run lint`, `npm test`, and `npm run check:fixture`.

## Sample fixture project

`fixtures/sample-project` is a tiny project with `src/app.ts` (two `t()` calls), `locales/en.json` (with an unused key) and `locales/de.json` (missing one key). `fixtures/sample-project/expected-report.md` is the expected `report` output; `npm run check:fixture` regenerates the actual report and fails if it differs.
