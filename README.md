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
