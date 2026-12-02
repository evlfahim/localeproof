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
