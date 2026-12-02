import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseLocaleFile, stripJsonComments, type LocaleFile } from './parsers.js';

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
  if (!found && key.includes('.')) {
    // Nested path: update the nested value in place, preserving file formatting.
    const parts = key.split('.');
    const stack: string[] = [];
    const outLines: string[] = [];
    let nestedFound = false;
    for (const line of lines) {
      const openBraces = (line.match(/{/g) || []).length;
      const closeBraces = (line.match(/}/g) || []).length;
      const m = line.match(/^(\s*)"((?:[^"\\]|\\.)*)"(\s*:\s*)(.*)$/);
      if (m) {
        const seg = JSON.parse(`"${m[2]}"`);
        const pathStr = [...stack, seg].join('.');
        if (pathStr === key && !nestedFound) {
          const rest = m[4].trim();
          const valMatch = rest.match(/^"((?:[^"\\]|\\.)*)"(\s*,?\s*)$/);
          if (valMatch) {
            outLines.push(`${m[1]}"${m[2]}"${m[3]}${JSON.stringify(newValue)}${valMatch[2]}`);
            nestedFound = true;
            // track braces for path tracking
            if (openBraces > closeBraces) stack.push(seg);
            else if (closeBraces > openBraces) {
              let closes = closeBraces - openBraces;
              while (closes > 0 && stack.length > 0) { stack.pop(); closes--; }
            }
            continue;
          }
        }
        if (openBraces > closeBraces) stack.push(seg);
        else if (closeBraces > openBraces) {
          let closes = closeBraces - openBraces;
          while (closes > 0 && stack.length > 0) { stack.pop(); closes--; }
        }
      } else {
        if (closeBraces > openBraces) {
          let closes = closeBraces - openBraces;
          while (closes > 0 && stack.length > 0) { stack.pop(); closes--; }
        }
      }
      outLines.push(line);
    }
    if (nestedFound) {
      fs.writeFileSync(file, outLines.join('\n'));
      return;
    }
    // fall through to flat append
  }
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
