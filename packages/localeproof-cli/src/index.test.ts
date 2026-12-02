import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import * as path from 'node:path';
import { CLI_VERSION } from './index.js';

const fixture = path.resolve(__dirname, '../../../fixtures/sample-project');
const cli = path.resolve(__dirname, '../dist/cli.js');

describe('localeproof-cli', () => {
  it('exposes a version', () => {
    expect(CLI_VERSION).toBe('0.1.0');
  });
  it('scan prints health summary', () => {
    const out = execFileSync(process.execPath, [cli, 'scan', '-d', fixture], { encoding: 'utf8' });
    expect(out).toContain('Overall coverage');
    expect(out).toContain('greeting.bye');
  });
  it('diff shows per-locale values', () => {
    const out = execFileSync(process.execPath, [cli, 'diff', 'greeting.hello', '-d', fixture], { encoding: 'utf8' });
    expect(out).toContain('en: Hello');
    expect(out).toContain('de: Hallo');
  });
  it('report writes markdown', () => {
    const out = execFileSync(process.execPath, [cli, 'report', '-d', fixture], { encoding: 'utf8' });
    expect(out).toContain('# LocaleProof Report');
  });
});
