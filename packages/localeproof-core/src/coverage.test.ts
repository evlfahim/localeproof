import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractPlaceholders, analyzeProject } from './coverage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.resolve(__dirname, '../../../fixtures/sample-project');

describe('extractPlaceholders', () => {
  it('extracts {name} and {{name}} and %s', () => {
    expect(extractPlaceholders('Hello {name}')).toEqual(['name']);
    expect(extractPlaceholders('Hi {{user}}!')).toEqual(['user']);
    expect(extractPlaceholders('%s of %d')).toEqual(['%d', '%s']);
  });
});

describe('analyzeProject', () => {
  it('reports coverage, missing, unused, mismatches', () => {
    const r = analyzeProject(fixture);
    expect(r.locales.sort()).toEqual(['de', 'en']);
    expect(r.totalUsedKeys).toBe(2);
    const en = r.localeCoverage.find((l) => l.locale === 'en')!;
    const de = r.localeCoverage.find((l) => l.locale === 'de')!;
    expect(en.coverage).toBe(1);
    expect(de.coverage).toBeCloseTo(0.5);
    expect(de.missing).toContain('greeting.bye');
    expect(en.unused).toContain('unused.key');
    expect(r.missing.find((m) => m.key === 'greeting.bye')?.locales).toContain('de');
    expect(r.unused.find((u) => u.key === 'unused.key')).toBeDefined();
  });
});
