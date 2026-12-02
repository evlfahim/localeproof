# Sample fixture project

A tiny fixture used by tests and CI. It contains:
- `src/app.ts` — source with `t('key')` calls
- `src/i18n.ts` — the `t()` helper
- `locales/en.json`, `locales/de.json` — locale files with a missing key and an unused key
- `expected-report.md` — the expected `localeproof report` output (checked by `npm run check:fixture`)

Run it:

```sh
node packages/localeproof-cli/dist/cli.js report -d fixtures/sample-project
npm run check:fixture
```
