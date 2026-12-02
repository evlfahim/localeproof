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
