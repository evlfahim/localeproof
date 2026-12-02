import * as fs from 'node:fs';
import * as path from 'node:path';

export type LocaleFormat = 'json' | 'jsonc' | 'properties';

export interface LocaleFile {
  locale: string; // e.g. "en", "en-US"
  file: string; // absolute path
  format: LocaleFormat;
  keys: Record<string, string>;
}

// ---------- JSON / JSONC ----------

export function stripJsonComments(text: string): string {
  let out = '';
  let inString = false;
  let escape = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (escape) { out += c; escape = false; continue; }
    if (c === '\\' && inString) { out += c; escape = true; continue; }
    if (c === '"') { inString = !inString; out += c; continue; }
    if (!inString && c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      out += '\n';
      continue;
    }
    if (!inString && c === '/' && text[i + 1] === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i++;
      out += '\n';
      continue;
    }
    out += c;
  }
  return out;
}

export function parseJsonc(text: string): Record<string, string> {
  const stripped = stripJsonComments(text).replace(/,(\s*[}\]])/g, '$1');
  const parsed = JSON.parse(stripped);
  return flattenJson(parsed);
}

export function parseJson(text: string): Record<string, string> {
  const parsed = JSON.parse(text);
  return flattenJson(parsed);
}

function flattenJson(obj: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (obj === null || typeof obj !== 'object') return out;
  if (Array.isArray(obj)) {
    if (prefix) out[prefix] = obj.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('\n');
    return out;
  }
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      flattenJson(v, key, out);
    } else if (typeof v === 'string') {
      out[key] = v;
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out[key] = String(v);
    }
  }
  return out;
}

// ---------- .properties ----------

export function parseProperties(text: string): Record<string, string> {
  // Join continuation lines (backslash at end of line)
  const logical = text.replace(/\r\n/g, '\n').replace(/\\\n/g, '');
  const out: Record<string, string> = {};
  for (const rawLine of logical.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('!')) continue;
    const m = line.match(/^([^:=#\s][^:=#]*)(?:=|:|\s+)(.*)$/);
    if (!m) continue;
    const key = unescapeProperties(m[1].trim());
    const value = unescapeProperties(m[2].trim());
    if (key) out[key] = value;
  }
  return out;
}

function unescapeProperties(s: string): string {
  return s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, ch: string) => {
    if (ch.startsWith('u')) return String.fromCharCode(parseInt(ch.slice(1), 16));
    switch (ch) {
      case 't': return '\t';
      case 'n': return '\n';
      case 'r': return '\r';
      case 'f': return '\f';
      case 'b': return '\b';
      case 'a': return '\x07';
      case 's': return ' ';
      default: return ch;
    }
  });
}

// ---------- Locale discovery ----------

export interface DiscoverOptions {
  dirs?: string[]; // relative dirs to search, default ['locales', 'i18n', 'lang', 'translations']
  extensions?: string[]; // default ['.json', '.jsonc', '.properties']
}

const DEFAULT_DIRS = ['locales', 'i18n', 'lang', 'translations'];
const DEFAULT_EXTS = ['.json', '.jsonc', '.properties'];

export function localeFromFilename(file: string): string {
  const base = path.basename(file).replace(/\.(json|jsonc|properties)$/i, '');
  return base;
}

export function parseLocaleFile(file: string): LocaleFile {
  const ext = path.extname(file).toLowerCase();
  const text = fs.readFileSync(file, 'utf8');
  let format: LocaleFormat;
  let keys: Record<string, string>;
  if (ext === '.json') { format = 'json'; keys = parseJson(text); }
  else if (ext === '.jsonc') { format = 'jsonc'; keys = parseJsonc(text); }
  else if (ext === '.properties') { format = 'properties'; keys = parseProperties(text); }
  else throw new Error(`Unsupported locale file format: ${ext}`);
  return { locale: localeFromFilename(file), file, format, keys };
}

export function discoverLocales(rootDir: string, options: DiscoverOptions = {}): LocaleFile[] {
  const dirs = options.dirs ?? DEFAULT_DIRS;
  const exts = options.extensions ?? DEFAULT_EXTS;
  const found: LocaleFile[] = [];
  for (const d of dirs) {
    const dir = path.join(rootDir, d);
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      const full = path.join(dir, f);
      if (!fs.statSync(full).isFile()) continue;
      if (!exts.includes(path.extname(f).toLowerCase())) continue;
      try {
        found.push(parseLocaleFile(full));
      } catch (err) {
        throw new Error(`Failed to parse locale file ${full}: ${(err as Error).message}`);
      }
    }
  }
  return found;
}
