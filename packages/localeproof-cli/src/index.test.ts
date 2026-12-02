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

describe('copy/suggest/edit', () => {
  it('suggest prints fallback for missing locale', () => {
    const out = execFileSync(process.execPath, [cli, 'suggest', 'greeting.bye', '-d', fixture], { encoding: 'utf8' });
    expect(out).toContain('fallback');
    expect(out).toContain('Goodbye');
  });
  it('copy prints value', () => {
    const out = execFileSync(process.execPath, [cli, 'copy', 'greeting.hello', '-d', fixture], { encoding: 'utf8' });
    expect(out).toContain('en: Hello');
    expect(out).toContain('de: Hallo');
  });
  it('edit updates a locale file via stdin', () => {
    const fs = require('node:fs');
    const os = require('node:os');
    const path2 = require('node:path');
    const tmp = fs.mkdtempSync(path2.join(os.tmpdir(), 'lp-cli-'));
    fs.mkdirSync(path2.join(tmp, 'locales'));
    fs.writeFileSync(path2.join(tmp, 'locales', 'en.json'), JSON.stringify({ 'greeting.hello': 'Hello' }, null, 2));
    fs.writeFileSync(path2.join(tmp, 'locales', 'de.json'), JSON.stringify({ 'greeting.hello': 'Hallo' }, null, 2));
    execFileSync(process.execPath, [cli, 'edit', 'greeting.hello', '-l', 'de', '-d', tmp, '--stdin'], { input: 'Hallo Welt\n', encoding: 'utf8' });
    const updated = JSON.parse(fs.readFileSync(path2.join(tmp, 'locales', 'de.json'), 'utf8'));
    expect(updated['greeting.hello']).toBe('Hallo Welt');
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});

describe('dashboard', () => {
  it('writes an HTML dashboard', () => {
    const fs = require('node:fs');
    const os = require('node:os');
    const path2 = require('node:path');
    const tmp = fs.mkdtempSync(path2.join(os.tmpdir(), 'lp-dash-'));
    const out = path2.join(tmp, 'dash.html');
    execFileSync(process.execPath, [cli, 'dashboard', '-d', fixture, '-o', out], { encoding: 'utf8' });
    const html = fs.readFileSync(out, 'utf8');
    expect(html).toContain('LocaleProof Dashboard');
    expect(html).toContain('greeting.hello');
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});
