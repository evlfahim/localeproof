import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  parseJson, parseJsonc, parseProperties, discoverLocales, parseLocaleFile, localeFromFilename,
} from './parsers.js';

describe('parseJson', () => {
  it('flattens nested objects', () => {
    expect(parseJson('{"a":{"b":"x","c":"y"},"d":"z"}')).toEqual({ 'a.b': 'x', 'a.c': 'y', d: 'z' });
  });
  it('stringifies numbers and booleans', () => {
    expect(parseJson('{"n":42,"b":true}')).toEqual({ n: '42', b: 'true' });
  });
});

describe('parseJsonc', () => {
  it('strips comments and trailing commas', () => {
    const text = `{
      // line comment
      "a": "x", /* block */
      "b": "y",
    }`;
    expect(parseJsonc(text)).toEqual({ a: 'x', b: 'y' });
  });
  it('does not strip // inside strings', () => {
    expect(parseJsonc('{"url":"https://example.com"}')).toEqual({ url: 'https://example.com' });
  });
});

describe('parseProperties', () => {
  it('parses key=value, key:value, comments, continuations', () => {
    const text = `# comment
key1=value1
key2: value2
key3 value3
long-key=part1\\
  part2
`;
    expect(parseProperties(text)).toEqual({
      key1: 'value1',
      key2: 'value2',
      key3: 'value3',
      'long-key': 'part1  part2',
    });
  });
  it('unescapes unicode and escapes', () => {
    expect(parseProperties('a=\\u0041\\t\\n')).toEqual({ a: 'A\t\n' });
  });
});

describe('localeFromFilename', () => {
  it('strips extension', () => {
    expect(localeFromFilename('/x/locales/en-US.json')).toBe('en-US');
    expect(localeFromFilename('/x/de.properties')).toBe('de');
  });
});

describe('discoverLocales', () => {
  it('discovers and parses locale files from default dirs', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-locales-'));
    try {
      fs.mkdirSync(path.join(tmp, 'locales'));
      fs.writeFileSync(path.join(tmp, 'locales', 'en.json'), '{"a":"b"}');
      fs.writeFileSync(path.join(tmp, 'locales', 'de.jsonc'), '{ // c\n "a":"c" }');
      fs.writeFileSync(path.join(tmp, 'locales', 'fr.properties'), 'a=d\n');
      fs.writeFileSync(path.join(tmp, 'locales', 'ignored.txt'), 'nope');
      const found = discoverLocales(tmp);
      expect(found.map((f) => f.locale).sort()).toEqual(['de', 'en', 'fr']);
      expect(found.find((f) => f.locale === 'en')!.keys).toEqual({ a: 'b' });
      expect(found.find((f) => f.locale === 'de')!.format).toBe('jsonc');
      expect(found.find((f) => f.locale === 'fr')!.keys).toEqual({ a: 'd' });
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('parses the sample fixture project', () => {
    const fixture = path.resolve(__dirname, '../../../fixtures/sample-project');
    const found = discoverLocales(fixture);
    expect(found.map((f) => f.locale).sort()).toEqual(['de', 'en']);
    expect(found.find((f) => f.locale === 'en')!.keys['greeting.hello']).toBe('Hello');
  });
});

describe('parseLocaleFile', () => {
  it('throws on unsupported extension', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-bad-'));
    try {
      const f = path.join(tmp, 'x.xml');
      fs.writeFileSync(f, '<a/>');
      expect(() => parseLocaleFile(f)).toThrow(/Unsupported/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
