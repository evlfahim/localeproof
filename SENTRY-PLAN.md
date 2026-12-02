# LocaleProof

> A local-first i18n proof tool that ties every translation key to its code usage, diffs locales, flags stale/unused keys, and proposes edits — with a VS Code plugin as the thin UI layer over a standalone CLI.

Task: LocaleProof: local-first i18n proof that ties every string key to code and locale diffs, flags stale keys, one-click copy/edit; better than localization tools by tying every key to implementation and proposing edits, later a VS Code plugin #i18n #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- Sherlock: adds key-to-code linking and stale-key detection beyond inline decorations
- l10n-dev: fully local, no paid service, with diffs and proposed edits instead of one-shot AI translation
- i18ntk Workbench: adds one-click copy/edit and proposed-edit workflows on top of its diagnostics
- vscode-extension-i18n-helper: goes beyond hover details to full locale diffs and stale-key flagging

## Features
- Scan source code for t()/i18n.t()/$t() calls and build a key-to-file/line index
- Parse locale files (JSON/JSONC, ARB, XML, YAML, .properties) and cross-check key coverage across locales
- Locale diff view: per-key side-by-side comparison across languages with missing/extra/stale flags
- Stale key detection: keys in locale files never referenced in code, and code keys missing from locales
- Placeholder/ICU mismatch detection across locales
- One-click copy of a key's value or all locales to clipboard
- One-click edit of a locale value inline, with proposed-edit suggestions (e.g., untranslated fallback, expansion risk)
- CLI report (JSON/Markdown) of health: coverage %, missing, unused, mismatches
- Local-first: no network, no accounts, all data stays in the repo
- VS Code plugin: sidebar tree, hover, diagnostics, code actions — thin UI over the core engine

## Stack
TypeScript/Node (core engine as a library, CLI via commander, VS Code extension as thin wrapper; plain web dashboard optional)

## Becoming a plugin
VS Code plugin: core engine lives in a separate npm package (localeproof-core) with zero VS Code imports; the extension imports it for the sidebar tree, hover provider, diagnostics, and code actions, so the same engine powers CLI and plugin

## Steps
- [x] 1. Scaffold npm workspace: localeproof-core (engine), localeproof-cli, localeproof-vscode; add vitest and a sample fixture project
- [x] 2. Implement source scanner: regex/AST-lite extraction of t('key')/i18n.t()/$t() calls with file/line locations; unit test against fixtures
- [x] 3. Implement locale parsers for JSON/JSONC and .properties; unit test key extraction and locale discovery
- [x] 4. Build coverage/diff engine: per-key coverage across locales, missing/extra/stale keys, placeholder mismatch checks; unit test
- [x] 5. Add CLI: `localeproof scan` prints health summary, `localeproof diff <key>` shows per-locale values, `localeproof report` writes Markdown/JSON report
- [x] 6. Add one-click copy/edit commands in CLI (copy value, edit value via stdin/editor) and proposed-edit suggestions (fallback, expansion risk)
- [x] 7. Add web dashboard (optional): local static page rendering the report with diff view and copy buttons
- [x] 8. Write VS Code extension: sidebar tree (locales, keys, issues), hover provider for key values, diagnostics for missing/stale keys, code actions for copy/edit
- [x] 9. Wire extension to localeproof-core via npm dependency; verify it runs without network
- [x] 10. Add CI workflow (npm test, lint) and sample fixture project with expected report
- [x] 11. Write README: install, run CLI, run extension, how to turn into plugin (core/UI split), and how to extend parsers
- [x] 12. Fix nested-JSON edit to update the nested value in place instead of appending a flat duplicate key
- [ ] 13. Make source-locale selection deterministic (e.g., explicit default/en/first-declared) and skip self-comparison when -l matches source
- [ ] 14. Report 0-locale/0-key projects as 0% or 'no data' instead of 100% coverage
- [ ] 15. Make report JSON paths relative to rootDir and fix the README offline verification command
