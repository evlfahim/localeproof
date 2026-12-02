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

describe('empty project', () => {
  it('reports null coverage when no locales or no used keys', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');
    const path2 = await import('node:path');
    const tmp = fs.mkdtempSync(path2.join(os.tmpdir(), 'lp-empty-'));
    try {
      const r = analyzeProject(tmp);
      expect(r.locales).toEqual([]);
      expect(r.overallCoverage).toBeNull();
      expect(r.localeCoverage).toEqual([]);
      fs.mkdirSync(path2.join(tmp, 'locales'));
      fs.writeFileSync(path2.join(tmp, 'locales', 'en.json'), JSON.stringify({ 'unused.key': 'x' }));
      const r2 = analyzeProject(tmp);
      expect(r2.totalUsedKeys).toBe(0);
      expect(r2.localeCoverage[0].coverage).toBeNull();
      expect(r2.overallCoverage).toBeNull();
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
