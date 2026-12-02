import type { CoverageReport } from './coverage.js';

export function toJson(report: CoverageReport): string {
  return JSON.stringify(report, null, 2);
}

export function toMarkdown(report: CoverageReport): string {
  const lines: string[] = [];
  lines.push('# LocaleProof Report');
  lines.push('');
  lines.push(`- Root: \`${report.rootDir}\``);
  lines.push(`- Locales: ${report.locales.join(', ') || '(none)'}`);
  lines.push(`- Source locale: ${report.sourceLocale ?? '(none)'}`);
  lines.push(`- Used keys: ${report.totalUsedKeys}`);
  lines.push(`- Locale keys: ${report.totalLocaleKeys}`);
  lines.push(`- Overall coverage: ${report.overallCoverage === null ? 'no data' : (report.overallCoverage * 100).toFixed(1) + '%'}`);
  lines.push('');
  lines.push('## Per-locale coverage');
  lines.push('');
  lines.push('| Locale | Coverage | Covered | Missing | Unused |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const lc of report.localeCoverage) {
    lines.push(`| ${lc.locale} | ${lc.coverage === null ? 'no data' : (lc.coverage * 100).toFixed(1) + '%'} | ${lc.coveredKeys}/${lc.usedKeys} | ${lc.missing.length} | ${lc.unused.length} |`);
  }
  lines.push('');
  lines.push('## Missing keys');
  lines.push('');
  if (report.missing.length === 0) lines.push('_None._');
  for (const m of report.missing) lines.push(`- \`${m.key}\` — missing in: ${m.locales.join(', ')}`);
  lines.push('');
  lines.push('## Unused keys');
  lines.push('');
  if (report.unused.length === 0) lines.push('_None._');
  for (const u of report.unused) lines.push(`- \`${u.key}\` — in: ${u.locales.join(', ')}`);
  lines.push('');
  lines.push('## Placeholder mismatches');
  lines.push('');
  if (report.mismatched.length === 0) lines.push('_None._');
  for (const m of report.mismatched) lines.push(`- \`${m.key}\` — ${m.detail}`);
  lines.push('');
  return lines.join('\n');
}
