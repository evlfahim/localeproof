import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import { analyzeProject } from './coverage.js';
import { renderDashboard } from './dashboard.js';

const fixture = path.resolve(__dirname, '../../../fixtures/sample-project');

describe('renderDashboard', () => {
  it('produces a self-contained HTML page with report data', () => {
    const report = analyzeProject(fixture);
    const html = renderDashboard(report);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('LocaleProof Dashboard');
    expect(html).toContain('greeting.hello');
    expect(html).toContain('overallCoverage');
    expect(html).not.toContain('<script src');
  });
});
