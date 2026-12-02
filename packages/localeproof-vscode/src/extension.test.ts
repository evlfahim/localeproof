import { describe, it, expect, beforeEach } from 'vitest';
import * as path from 'node:path';
import { analyzeProject } from 'localeproof-core';
import { buildTree, buildHover, buildDiagnostics, buildCodeActions, activate } from './extension.js';

const FIXTURE = path.resolve(__dirname, '../../../fixtures/sample-project');

describe('localeproof-vscode', () => {
  let report: ReturnType<typeof analyzeProject>;
  beforeEach(() => { report = analyzeProject(FIXTURE); });

  it('activates without throwing', () => {
    expect(() => activate({ subscriptions: [] } as never)).not.toThrow();
  });

  it('builds a tree with locales, keys and issues', () => {
    const tree = buildTree(report);
    expect(tree.children?.map((c) => c.label)).toEqual(['Locales', 'Keys', 'Issues']);
    const locales = tree.children![0].children!;
    expect(locales.map((l) => l.label)).toContain('en');
    const keys = tree.children![1].children!;
    expect(keys.map((k) => k.label)).toContain('greeting.hello');
    const issues = tree.children![2].children!;
    expect(issues.length).toBeGreaterThan(0);
  });

  it('builds hover markdown with per-locale values', () => {
    const md = buildHover(report, 'greeting.hello');
    expect(md.value).toContain('greeting.hello');
    expect(md.value).toContain('en');
    expect(md.value).toContain('Hallo');
  });

  it('builds diagnostics for missing keys and unused keys', () => {
    const diags = buildDiagnostics(report);
    const all = [...diags.values()].flat();
    expect(all.some((d) => d.message.includes('Missing in'))).toBe(true);
    expect(all.some((d) => d.message.includes('Unused key'))).toBe(true);
  });

  it('builds code actions for a key', () => {
    const actions = buildCodeActions(report, 'greeting.bye');
    expect(actions.some((a) => a.title.startsWith('Copy'))).toBe(true);
    expect(actions.some((a) => a.title.startsWith('Edit'))).toBe(true);
  });
});
