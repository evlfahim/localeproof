import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import { analyzeProject } from './coverage.js';
import { suggestForKey } from './suggestions.js';

const fixture = path.resolve(__dirname, '../../../fixtures/sample-project');

describe('suggestions', () => {
  it('suggests fallback for missing locale', () => {
    const report = analyzeProject(fixture);
    const s = suggestForKey(report, 'greeting.bye');
    expect(s.some((x) => x.type === 'fallback' && x.suggestedValue === 'Goodbye')).toBe(true);
  });
  it('flags identical-to-source values', () => {
    const report = analyzeProject(fixture);
    const s = suggestForKey(report, 'greeting.hello');
    // de is "Hallo", not identical; no untranslated expected
    expect(s.every((x) => x.type !== 'untranslated')).toBe(true);
  });
});

describe('deterministic source locale', () => {
  it('picks en over de as source', () => {
    const report = analyzeProject(fixture);
    expect(report.sourceLocale).toBe('en');
  });
  it('skips self-comparison when -l matches source', () => {
    const report = analyzeProject(fixture);
    expect(suggestForKey(report, 'greeting.hello', 'en')).toEqual([]);
  });
  it('explicit source locale via analyzeProject', () => {
    const report = analyzeProject(fixture, { sourceLocale: 'de' });
    expect(report.sourceLocale).toBe('de');
    expect(suggestForKey(report, 'greeting.hello', 'de')).toEqual([]);
    const s = suggestForKey(report, 'greeting.hello', 'en');
    expect(s.every((x) => x.type !== 'untranslated')).toBe(true);
  });
});
