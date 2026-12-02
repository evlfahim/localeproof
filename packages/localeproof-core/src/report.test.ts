import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import { analyzeProject } from './coverage.js';
import { toJson, toMarkdown } from './report.js';

const fixture = path.resolve(__dirname, '../../../fixtures/sample-project');

describe('report', () => {
  it('produces valid JSON', () => {
    const report = analyzeProject(fixture);
    const parsed = JSON.parse(toJson(report));
    expect(parsed.locales).toContain('en');
    expect(parsed.totalUsedKeys).toBe(2);
  });
  it('produces markdown with sections', () => {
    const md = toMarkdown(analyzeProject(fixture));
    expect(md).toContain('# LocaleProof Report');
    expect(md).toContain('## Missing keys');
    expect(md).toContain('greeting.bye');
  });
});

describe('relativized paths', () => {
  it('JSON report uses paths relative to rootDir', () => {
    const report = analyzeProject(fixture);
    const parsed = JSON.parse(toJson(report));
    expect(parsed.keys.every((k: any) => k.usages.every((u: any) => !path.isAbsolute(u.file)))).toBe(true);
    expect(parsed.localeCoverage.every((lc: any) => !path.isAbsolute(lc.file))).toBe(true);
    expect(parsed.localeCoverage.find((lc: any) => lc.locale === 'en').file).toBe(path.join('locales', 'en.json'));
  });
  it('markdown report does not leak absolute paths in usage lines', () => {
    const md = toMarkdown(analyzeProject(fixture));
    expect(md).not.toContain(fixture + path.sep);
  });
});
