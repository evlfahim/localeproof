import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import { extractKeysFromSource, scanSources } from './scanner.js';

describe('extractKeysFromSource', () => {
  it('extracts t(), i18n.t(), $t() calls with line/column', () => {
    const src = `import { t } from './i18n';
const a = t('greeting.hello');
const b = i18n.t("greeting.bye");
const c = $t('farewell');
`;
    const r = extractKeysFromSource(src, '/x/app.ts');
    expect(r.map((x) => x.key)).toEqual(['greeting.hello', 'greeting.bye', 'farewell']);
    expect(r[0].line).toBe(2);
    expect(r[1].line).toBe(3);
    expect(r[2].line).toBe(4);
    expect(r[0].call).toBe('t');
    expect(r[1].call).toBe('i18n.t');
    expect(r[2].call).toBe('$t');
  });

  it('skips template literals with interpolation', () => {
    const src = 'const a = t(`greeting.${name}`);\nconst b = t(\'static.key\');';
    const r = extractKeysFromSource(src, '/x/a.ts');
    expect(r.map((x) => x.key)).toEqual(['static.key']);
  });
});

describe('scanSources', () => {
  it('scans the sample fixture project', () => {
    const root = path.resolve(__dirname, '../../../fixtures/sample-project');
    const r = scanSources(root);
    const keys = r.map((x) => x.key);
    expect(keys).toContain('greeting.hello');
    expect(keys).toContain('greeting.bye');
    expect(r.every((x) => x.file.endsWith('.ts'))).toBe(true);
    expect(r.every((x) => x.line >= 1)).toBe(true);
  });
});
