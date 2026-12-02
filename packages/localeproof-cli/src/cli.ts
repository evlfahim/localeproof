#!/usr/bin/env node
import { Command } from 'commander';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { analyzeProject, toJson, toMarkdown, renderDashboard } from 'localeproof-core';

const program = new Command();
program
  .name('localeproof')
  .description('Local-first i18n proof: tie every key to code, diff locales, flag stale keys.')
  .version('0.1.0');

function resolveRoot(dir?: string): string {
  return path.resolve(dir ?? process.cwd());
}

program
  .command('scan')
  .description('Print health summary for a project')
  .option('-d, --dir <dir>', 'project root', '.')
  .option('-s, --source-locale <locale>', 'source locale for suggestions')
  .action((opts) => {
    const root = resolveRoot(opts.dir);
    const report = analyzeProject(root, { sourceLocale: opts.sourceLocale });
    console.log(`LocaleProof — ${root}`);
    console.log(`Locales: ${report.locales.join(', ') || '(none)'}`);
    console.log(`Used keys: ${report.totalUsedKeys}   Locale keys: ${report.totalLocaleKeys}`);
    console.log(`Overall coverage: ${report.overallCoverage === null ? 'no data' : (report.overallCoverage * 100).toFixed(1) + '%'}`);
    console.log('');
    for (const lc of report.localeCoverage) {
      console.log(`  ${lc.locale}: ${lc.coverage === null ? 'no data' : (lc.coverage * 100).toFixed(1) + '%'} (${lc.coveredKeys}/${lc.usedKeys}) missing=${lc.missing.length} unused=${lc.unused.length}`);
    }
    if (report.missing.length) {
      console.log('');
      console.log('Missing keys:');
      for (const m of report.missing) console.log(`  ${m.key} (missing in ${m.locales.join(', ')})`);
    }
    if (report.unused.length) {
      console.log('');
      console.log('Unused keys:');
      for (const u of report.unused) console.log(`  ${u.key}`);
    }
    if (report.mismatched.length) {
      console.log('');
      console.log('Placeholder mismatches:');
      for (const m of report.mismatched) console.log(`  ${m.key}: ${m.detail}`);
    }
  });

program
  .command('diff')
  .description('Show per-locale values for a key')
  .argument('<key>', 'translation key')
  .option('-d, --dir <dir>', 'project root', '.')
  .action((key, opts) => {
    const root = resolveRoot(opts.dir);
    const report = analyzeProject(root);
    const entry = report.keys.find((k) => k.key === key);
    if (!entry) {
      console.error(`Key not found: ${key}`);
      process.exitCode = 1;
      return;
    }
    console.log(`Key: ${key}`);
    if (entry.usages.length) {
      console.log('Usages:');
      for (const u of entry.usages) console.log(`  ${path.relative(root, u.file)}:${u.line}:${u.column} (${u.call})`);
    } else {
      console.log('Usages: (none — unused key)');
    }
    console.log('');
    console.log('Locales:');
    for (const locale of report.locales) {
      const v = entry.values[locale];
      if (v === undefined) console.log(`  ${locale}: (missing)`);
      else console.log(`  ${locale}: ${v}`);
    }
    if (entry.placeholderMismatch) console.log('\nPlaceholder mismatch detected.');
  });

program
  .command('report')
  .description('Write a Markdown or JSON report')
  .option('-d, --dir <dir>', 'project root', '.')
  .option('-f, --format <fmt>', 'json | md', 'md')
  .option('-o, --out <file>', 'output file (default stdout)')
  .action((opts) => {
    const root = resolveRoot(opts.dir);
    const fmt = opts.format.toLowerCase();
    if (fmt !== 'json' && fmt !== 'md' && fmt !== 'markdown') {
      console.error(`Unknown format: ${opts.format} (use json or md)`);
      process.exitCode = 1;
      return;
    }
    const report = analyzeProject(root);
    const out = fmt === 'json' ? toJson(report) : toMarkdown(report);
    if (opts.out) {
      fs.writeFileSync(opts.out, out);
      console.log(`Report written to ${opts.out}`);
    } else {
      console.log(out);
    }
  });

program
  .command('dashboard')
  .description('Write a static HTML dashboard')
  .option('-d, --dir <dir>', 'project root', '.')
  .option('-o, --out <file>', 'output file (default: localeproof-dashboard.html)')
  .action((opts) => {
    const root = resolveRoot(opts.dir);
    const report = analyzeProject(root);
    const out = opts.out ?? path.join(root, 'localeproof-dashboard.html');
    fs.writeFileSync(out, renderDashboard(report));
    console.log(`Dashboard written to ${out}`);
  });

// --- Step 6: copy / edit / suggest ---
import { suggestForKey, updateLocaleValue, findLocaleFile } from 'localeproof-core';
import { execFileSync } from 'node:child_process';
import * as readline from 'node:readline';
import * as os from 'node:os';

function copyToClipboard(text: string): boolean {
  const candidates: [string, string[]][] = [
    ['pbcopy', []],
    ['xclip', ['-selection', 'clipboard']],
    ['xsel', ['--clipboard', '--input']],
    ['wl-copy', []],
  ];
  for (const [cmd, args] of candidates) {
    try {
      execFileSync(cmd, args, { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
      return true;
    } catch { /* try next */ }
  }
  return false;
}

program
  .command('copy')
  .description('Copy a key value (or all locales) to clipboard')
  .argument('<key>', 'translation key')
  .option('-d, --dir <dir>', 'project root', '.')
  .option('-l, --locale <locale>', 'locale to copy (default: all locales)')
  .action((key, opts) => {
    const root = resolveRoot(opts.dir);
    const report = analyzeProject(root);
    const entry = report.keys.find((k) => k.key === key);
    if (!entry) { console.error(`Key not found: ${key}`); process.exitCode = 1; return; }
    let text: string;
    if (opts.locale) {
      const v = entry.values[opts.locale];
      if (v === undefined) { console.error(`Key ${key} missing in locale ${opts.locale}`); process.exitCode = 1; return; }
      text = v;
    } else {
      text = report.locales.map((l) => `${l}: ${entry.values[l] ?? '(missing)'}`).join('\n');
    }
    const copied = copyToClipboard(text);
    console.log(text);
    if (!copied) console.error('(clipboard unavailable — value printed above)');
  });

program
  .command('suggest')
  .description('Show proposed-edit suggestions for a key')
  .argument('<key>', 'translation key')
  .option('-d, --dir <dir>', 'project root', '.')
  .option('-l, --locale <locale>', 'locale to check')
  .option('-s, --source-locale <locale>', 'source locale for suggestions')
  .action((key, opts) => {
    const root = resolveRoot(opts.dir);
    const report = analyzeProject(root, { sourceLocale: opts.sourceLocale });
    const suggestions = suggestForKey(report, key, opts.locale);
    if (!suggestions.length) { console.log('No suggestions.'); return; }
    for (const s of suggestions) {
      console.log(`[${s.type}] ${s.message}`);
      if (s.suggestedValue !== undefined) console.log(`  suggested: ${s.suggestedValue}`);
    }
  });

program
  .command('edit')
  .description('Edit a locale value (stdin or $EDITOR)')
  .argument('<key>', 'translation key')
  .requiredOption('-l, --locale <locale>', 'locale to edit')
  .option('-d, --dir <dir>', 'project root', '.')
  .option('-i, --stdin', 'read new value from stdin')
  .action(async (key, opts) => {
    const root = resolveRoot(opts.dir);
    const localeFile = findLocaleFile(root, opts.locale);
    if (!localeFile) { console.error(`Locale file not found for ${opts.locale}`); process.exitCode = 1; return; }
    let newValue: string;
    if (opts.stdin) {
      newValue = (await readStdin()).trim();
    } else if (process.env.EDITOR) {
      const tmp = path.join(os.tmpdir(), `localeproof-${Date.now()}.tmp`);
      const current = localeFile.keys[key] ?? '';
      fs.writeFileSync(tmp, current);
      execFileSync(process.env.EDITOR, [tmp], { stdio: 'inherit' });
      newValue = fs.readFileSync(tmp, 'utf8').trim();
      fs.unlinkSync(tmp);
    } else {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      newValue = await new Promise<string>((resolve) => rl.question(`New value for ${key} (${opts.locale}): `, (a) => { rl.close(); resolve(a); }));
    }
    if (!newValue) { console.error('Empty value — aborting.'); process.exitCode = 1; return; }
    updateLocaleValue(localeFile.file, key, newValue);
    console.log(`Updated ${key} in ${path.relative(root, localeFile.file)}`);
  });

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (data += c));
    process.stdin.on('end', () => resolve(data));
  });
}

program.parseAsync(process.argv);
