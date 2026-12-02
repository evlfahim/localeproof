#!/usr/bin/env node
import { Command } from 'commander';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { analyzeProject, toJson, toMarkdown } from 'localeproof-core';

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
  .action((opts) => {
    const root = resolveRoot(opts.dir);
    const report = analyzeProject(root);
    console.log(`LocaleProof — ${root}`);
    console.log(`Locales: ${report.locales.join(', ') || '(none)'}`);
    console.log(`Used keys: ${report.totalUsedKeys}   Locale keys: ${report.totalLocaleKeys}`);
    console.log(`Overall coverage: ${(report.overallCoverage * 100).toFixed(1)}%`);
    console.log('');
    for (const lc of report.localeCoverage) {
      console.log(`  ${lc.locale}: ${(lc.coverage * 100).toFixed(1)}% (${lc.coveredKeys}/${lc.usedKeys}) missing=${lc.missing.length} unused=${lc.unused.length}`);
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

program.parseAsync(process.argv);
