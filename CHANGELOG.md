# Changelog

## 0.1.0

Initial release.

### Core engine (`localeproof-core`)
- Source scanner: regex-lite extraction of `t()` / `i18n.t()` / `$t()` calls with file/line locations
- Locale parsers: JSON, JSONC, .properties; locale discovery across `locales/`, `i18n/`, `lang/`, `translations/`
- Coverage/diff engine: per-locale coverage, missing/extra/stale keys, placeholder/ICU mismatch detection
- Deterministic source-locale selection (explicit option > en/default preference > first-declared)
- Proposed-edit suggestions: untranslated fallback, expansion risk
- Inline value editing (JSON/JSONC/.properties) with nested-key in-place rewrite
- Markdown/JSON reports with paths relative to rootDir; dashboard HTML rendering

### CLI (`localeproof-cli`)
- `scan` — health summary
- `diff <key>` — per-locale values, usages, placeholder mismatch
- `report` — Markdown/JSON report
- `copy <key>` — copy value or all locales to clipboard
- `suggest <key>` — proposed-edit suggestions
- `edit <key> -l <locale>` — edit via stdin/`$EDITOR`/interactive prompt
- `dashboard` — self-contained static HTML dashboard

### VS Code extension (`localeproof-vscode`)
- Sidebar tree (Locales / Keys / Issues)
- Hover provider for key values
- Diagnostics for missing/stale keys and placeholder mismatches
- Code actions: copy, edit, apply suggestion
- Commands: refresh, copyKey, editKey, suggestKey

### Project
- npm workspace (core / cli / vscode), vitest, GitHub Actions CI
- Sample fixture project with expected report check
