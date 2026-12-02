import * as path from 'node:path';
import { scanSources, type KeyUsage } from './scanner.js';
import { discoverLocales, type LocaleFile } from './parsers.js';

export interface KeyCoverage {
  key: string;
  usages: KeyUsage[];
  values: Record<string, string>; // locale -> value
  missingLocales: string[]; // locales lacking this key
  placeholders: Record<string, string[]>; // locale -> placeholder names
  placeholderMismatch: boolean;
}

export interface LocaleCoverage {
  locale: string;
  file: string;
  totalKeys: number;
  usedKeys: number; // keys used in code
  coveredKeys: number; // used keys present in this locale
  coverage: number | null; // 0..1, null when no used keys (no data)
  missing: string[]; // used keys absent here
  unused: string[]; // keys here never used in code
}

export interface CoverageReport {
  rootDir: string;
  locales: string[];
  sourceLocale: string | undefined;
  keys: KeyCoverage[];
  localeCoverage: LocaleCoverage[];
  missing: { key: string; locales: string[] }[];
  unused: { key: string; locales: string[] }[];
  mismatched: { key: string; detail: string }[];
  overallCoverage: number | null; // null when no locales or no used keys
  totalUsedKeys: number;
  totalLocaleKeys: number;
}

// Extract placeholders: {name}, {{name}}, %s/%d/%f
export function extractPlaceholders(value: string): string[] {
  const out = new Set<string>();
  const re = /\{\{?([\w.-]+)\}?\}|%[sdfe]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(value)) !== null) {
    out.add(m[0].startsWith('%') ? m[0] : m[1]);
  }
  return [...out].sort();
}

export interface AnalyzeOptions {
  sourceLocale?: string; // explicit source locale; otherwise deterministic preference
}

const SOURCE_PREFERENCE = ['en', 'default', 'en-US', 'en-GB', 'en-CA', 'en-AU'];

export function pickSourceLocale(locales: string[], explicit?: string): string | undefined {
  if (explicit && locales.includes(explicit)) return explicit;
  for (const pref of SOURCE_PREFERENCE) {
    if (locales.includes(pref)) return pref;
  }
  return locales[0];
}

export function analyzeProject(rootDir: string, options: AnalyzeOptions = {}): CoverageReport {
  const usages = scanSources(rootDir);
  const locales = discoverLocales(rootDir);
  const localeNames = locales.map((l) => l.locale);
  const sourceLocale = pickSourceLocale(localeNames, options.sourceLocale);

  const usageByKey = new Map<string, KeyUsage[]>();
  for (const u of usages) {
    const arr = usageByKey.get(u.key) ?? [];
    arr.push(u);
    usageByKey.set(u.key, arr);
  }

  const allLocaleKeys = new Set<string>();
  for (const l of locales) for (const k of Object.keys(l.keys)) allLocaleKeys.add(k);

  const keys: KeyCoverage[] = [];
  const keySet = new Set([...usageByKey.keys(), ...allLocaleKeys]);
  for (const key of [...keySet].sort()) {
    const values: Record<string, string> = {};
    const missingLocales: string[] = [];
    const placeholders: Record<string, string[]> = {};
    for (const l of locales) {
      const v = l.keys[key];
      if (v === undefined) missingLocales.push(l.locale);
      else {
        values[l.locale] = v;
        placeholders[l.locale] = extractPlaceholders(v);
      }
    }
    const phSets = Object.values(placeholders).map((p) => p.join('|'));
    const placeholderMismatch = phSets.length > 1 && new Set(phSets).size > 1;
    keys.push({ key, usages: usageByKey.get(key) ?? [], values, missingLocales, placeholders, placeholderMismatch });
  }

  const localeCoverage: LocaleCoverage[] = locales.map((l) => {
    const usedKeys = [...usageByKey.keys()];
    const covered = usedKeys.filter((k) => l.keys[k] !== undefined);
    const missing = usedKeys.filter((k) => l.keys[k] === undefined);
    const unused = Object.keys(l.keys).filter((k) => !usageByKey.has(k));
    return {
      locale: l.locale,
      file: l.file,
      totalKeys: Object.keys(l.keys).length,
      usedKeys: usedKeys.length,
      coveredKeys: covered.length,
      coverage: usedKeys.length === 0 ? null : covered.length / usedKeys.length,
      missing,
      unused,
    };
  });

  const missing = keys
    .filter((k) => k.usages.length > 0 && k.missingLocales.length > 0)
    .map((k) => ({ key: k.key, locales: k.missingLocales }));

  const unused = keys
    .filter((k) => k.usages.length === 0)
    .map((k) => ({ key: k.key, locales: Object.keys(k.values) }));

  const mismatched = keys
    .filter((k) => k.placeholderMismatch)
    .map((k) => {
      const detail = Object.entries(k.placeholders).map(([loc, ph]) => `${loc}: ${ph.join(',') || '(none)'}`).join(' | ');
      return { key: k.key, detail };
    });

  const totalUsedKeys = usageByKey.size;
  const totalLocaleKeys = locales.reduce((n, l) => n + Object.keys(l.keys).length, 0);
  const valid = localeCoverage.filter((lc) => lc.coverage !== null);
  const overallCoverage = valid.length === 0 ? null : valid.reduce((n, lc) => n + (lc.coverage as number), 0) / valid.length;

  return {
    rootDir,
    locales: localeNames,
    sourceLocale,
    keys,
    localeCoverage,
    missing,
    unused,
    mismatched,
    overallCoverage,
    totalUsedKeys,
    totalLocaleKeys,
  };
}
