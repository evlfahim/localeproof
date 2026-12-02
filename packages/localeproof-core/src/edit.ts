import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseLocaleFile, type LocaleFile } from './parsers.js';

// Update a single key's value in a locale file, preserving file format.
export function updateLocaleValue(file: string, key: string, newValue: string): void {
  const ext = path.extname(file).toLowerCase();
  const text = fs.readFileSync(file, 'utf8');
  if (ext === '.properties') {
    const lines = text.split('\n');
    const keyRe = new RegExp(`^(\\s*)${escapeRegex(key)}(\\s*[:=]\\s*)`);
    let found = false;
    const out = lines.map((line) => {
      const m = line.match(keyRe);
      if (m) {
        found = true;
        return `${m[1]}${key}${m[2]}${escapeProperties(newValue)}`;
      }
      return line;
    });
    if (!found) out.push(`${key}=${escapeProperties(newValue)}`);
    fs.writeFileSync(file, out.join('\n'));
    return;
  }
  // JSON / JSONC: line-based replace of the key's string value
  const lines = text.split('\n');
  const keyRe = new RegExp(`^(\\s*"${escapeRegex(key)}"\\s*:\\s*)"((?:[^"\\\\]|\\\\.)*)"(\\s*,?\\s*)$`);
  let found = false;
  const out = lines.map((line) => {
    const m = line.match(keyRe);
    if (m) {
      found = true;
      return `${m[1]}${JSON.stringify(newValue)}${m[3]}`;
    }
    return line;
  });
  if (!found) {
    // append before final closing brace (best effort)
    const idx = out.map((l) => l.trim()).lastIndexOf('}');
    if (idx >= 0) {
      // ensure previous property line ends with a comma
      for (let i = idx - 1; i >= 0; i--) {
        if (out[i].trim() === '') continue;
        if (!out[i].trimEnd().endsWith(',')) out[i] = out[i].trimEnd() + ',';
        break;
      }
      out.splice(idx, 0, `  ${JSON.stringify(key)}: ${JSON.stringify(newValue)}`);
    } else {
      out.push(`${JSON.stringify(key)}: ${JSON.stringify(newValue)}`);
    }
  }
  fs.writeFileSync(file, out.join('\n'));
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeProperties(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/:/g, '\\:').replace(/#/g, '\\#');
}

export function findLocaleFile(rootDir: string, locale: string): LocaleFile | undefined {
  const dirs = ['locales', 'i18n', 'lang', 'translations'];
  for (const d of dirs) {
    const dir = path.join(rootDir, d);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (f.toLowerCase().startsWith(locale.toLowerCase()) && /\.(json|jsonc|properties)$/i.test(f)) {
        return parseLocaleFile(path.join(dir, f));
      }
    }
  }
  return undefined;
}
