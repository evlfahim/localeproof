import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { updateLocaleValue, findLocaleFile } from './edit.js';
import { parseLocaleFile } from './parsers.js';

let dir: string;
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-edit-')); });
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

describe('updateLocaleValue', () => {
  it('updates an existing JSON key', () => {
    const f = path.join(dir, 'en.json');
    fs.writeFileSync(f, JSON.stringify({ 'greeting.hello': 'Hello', 'other': 'x' }, null, 2));
    updateLocaleValue(f, 'greeting.hello', 'Hi there');
    expect(parseLocaleFile(f).keys['greeting.hello']).toBe('Hi there');
  });
  it('updates a nested JSON value in place', () => {
    const f = path.join(dir, 'en.json');
    fs.writeFileSync(f, JSON.stringify({ greeting: { hello: 'Hello', bye: 'Bye' }, other: 'x' }, null, 2));
    updateLocaleValue(f, 'greeting.hello', 'Hi');
    const parsed = JSON.parse(fs.readFileSync(f, 'utf8'));
    expect(parsed.greeting.hello).toBe('Hi');
    expect(parsed.greeting.bye).toBe('Bye');
    expect(parsed['greeting.hello']).toBeUndefined();
    expect(parseLocaleFile(f).keys['greeting.hello']).toBe('Hi');
  });
  it('adds a missing JSON key', () => {
    const f = path.join(dir, 'en.json');
    fs.writeFileSync(f, JSON.stringify({ 'other': 'x' }, null, 2));
    updateLocaleValue(f, 'new.key', 'new value');
    expect(parseLocaleFile(f).keys['new.key']).toBe('new value');
  });
  it('updates a .properties key', () => {
    const f = path.join(dir, 'en.properties');
    fs.writeFileSync(f, 'greeting.hello=Hello\nother=x\n');
    updateLocaleValue(f, 'greeting.hello', 'Hi');
    expect(parseLocaleFile(f).keys['greeting.hello']).toBe('Hi');
  });
  it('findLocaleFile locates locale file', () => {
    const root = path.resolve(__dirname, '../../../fixtures/sample-project');
    const lf = findLocaleFile(root, 'en');
    expect(lf?.locale).toBe('en');
  });
});
