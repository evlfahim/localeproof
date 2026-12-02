import * as fs from 'node:fs';
import * as path from 'node:path';

export interface KeyUsage {
  key: string;
  file: string; // absolute path
  line: number; // 1-based
  column: number; // 1-based
  call: string; // e.g. "t", "i18n.t", "$t"
}

export interface ScanOptions {
  extensions?: string[];
  ignore?: string[]; // regex strings matched against relative path
}

const DEFAULT_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.svelte'];
const DEFAULT_IGNORE = [/node_modules/, /dist/, /build/, /\.git/];

// Matches t('key'), i18n.t("key"), $t('key'), etc.
const CALL_RE = /(?:\b(?:i18n|intl)\.t|\$t|\bt)\s*\(\s*(['"`])([^'"`]+)\1/g;

export function extractKeysFromSource(source: string, file: string): KeyUsage[] {
  const results: KeyUsage[] = [];
  const lines = source.split(/\r?\n/);
  CALL_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = CALL_RE.exec(source)) !== null) {
    const key = m[2];
    if (!key || key.includes('${')) continue;
    const before = source.slice(0, m.index);
    const line = before.split('\n').length;
    const lineStart = before.lastIndexOf('\n') + 1;
    const column = m.index - lineStart + 1;
    const callMatch = m[0].match(/^([^(]+)\(/);
    results.push({ key, file, line, column, call: (callMatch ? callMatch[1].trim() : 't') });
  }
  return results;
}

function walk(dir: string, extensions: string[], ignore: RegExp[], out: string[]): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    const rel = path.relative(dir, full);
    if (e.isDirectory()) {
      if (ignore.some((r) => r.test(full))) continue;
      walk(full, extensions, ignore, out);
    } else if (e.isFile() && extensions.includes(path.extname(e.name))) {
      if (ignore.some((r) => r.test(full))) continue;
      out.push(full);
    }
  }
}

export function scanSources(rootDir: string, options: ScanOptions = {}): KeyUsage[] {
  const extensions = options.extensions ?? DEFAULT_EXTENSIONS;
  const ignore = [...DEFAULT_IGNORE, ...(options.ignore ?? []).map((s) => new RegExp(s))];
  const files: string[] = [];
  walk(rootDir, extensions, ignore, files);
  const results: KeyUsage[] = [];
  for (const f of files.sort()) {
    const src = fs.readFileSync(f, 'utf8');
    results.push(...extractKeysFromSource(src, f));
  }
  return results;
}
