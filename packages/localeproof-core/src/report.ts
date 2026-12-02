import * as path from 'node:path';
import type { CoverageReport } from './coverage.js';

// Return a copy of the report with all file paths made relative to rootDir,
// so reports are portable across machines/checkouts.
export function relativizeReport(report: CoverageReport): CoverageReport {
  const rel = (f: string) => {
    const r = path.relative(report.rootDir, f);
    return r === '' ? '.' : r;
  };
  return {
    ...report,
    keys: report.keys.map((k) => ({
      ...k,
      usages: k.usages.map((u) => ({ ...u, file: rel(u.file) })),
    })),
    localeCoverage: report.localeCoverage.map((lc) => ({ ...lc, file: rel(lc.file) })),
  };
}

export function toJson(report: CoverageReport): string {
  return JSON.stringify(relativizeReport(report), null, 2);
}

export function toMarkdown(report: CoverageReport): string {
  const r = relativizeReport(report);
  const lines: string[] = [];
  lines.push('# LocaleProof Report');
  lines.push('');
  lines.push(`- Root: \`${r.rootDir}\``);
  lines.push(`- Locales: ${r.locales.join(', ') || '(none)'}`);
  lines.push(`- Source locale: ${r.sourceLocale ?? '(none)'}`);
  lines.push(`- Used keys: ${r.totalUsedKeys}`);
  lines.push(`- Locale keys: ${r.totalLocaleKeys}`);
  lines.push(`- Overall coverage: ${r.overallCoverage === null ? 'no data' : (r.overallCoverage * 100).toFixed(1) + '%'}`);
  lines.push('');
  lines.push('## Per-locale coverage');
  lines.push('');
  lines.push('| Locale | Coverage | Covered | Missing | Unused |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const lc of r.localeCoverage) {
    lines.push(`| ${lc.locale} | ${lc.coverage === null ? 'no data' : (lc.coverage * 100).toFixed(1) + '%'} | ${lc.coveredKeys}/${lc.usedKeys} | ${lc.missing.length} | ${lc.unused.length} |`);
  }
  lines.push('');
  lines.push('## Missing keys');
  lines.push('');
  if (r.missing.length === 0) lines.push('_None._');
  for (const m of r.missing) lines.push(`- \`${m.key}\` — missing in: ${m.locales.join(', ')}`);
  lines.push('');
  lines.push('## Unused keys');
  lines.push('');
  if (r.unused.length === 0) lines.push('_None._');
  for (const u of r.unused) lines.push(`- \`${u.key}\` — in: ${u.locales.join(', ')}`);
  lines.push('');
  lines.push('## Placeholder mismatches');
  lines.push('');
  if (r.mismatched.length === 0) lines.push('_None._');
  for (const m of r.mismatched) lines.push(`- \`${m.key}\` — ${m.detail}`);
  lines.push('');
  return lines.join('\n');
}
