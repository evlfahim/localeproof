import type { CoverageReport, KeyCoverage } from './coverage.js';

export interface Suggestion {
  type: 'fallback' | 'expansion' | 'untranslated' | 'missing';
  message: string;
  suggestedValue?: string;
}

// Expansion risk: target value much longer than the source value
const EXPANSION_FACTOR = 1.3;

export function suggestForKey(report: CoverageReport, key: string, targetLocale?: string): Suggestion[] {
  const entry = report.keys.find((k) => k.key === key);
  if (!entry) return [{ type: 'missing', message: `Key ${key} not found` }];
  const suggestions: Suggestion[] = [];
  const defaultLocale = report.sourceLocale ?? report.locales.find((l) => entry.values[l] !== undefined) ?? report.locales[0];
  const sourceValue = defaultLocale ? entry.values[defaultLocale] : undefined;

  if (targetLocale && targetLocale === defaultLocale) return [];
  const localesToCheck = targetLocale ? [targetLocale] : report.locales;
  for (const locale of localesToCheck) {
    const value = entry.values[locale];
    if (value === undefined) {
      if (sourceValue !== undefined && locale !== defaultLocale) {
        suggestions.push({
          type: 'fallback',
          message: `${locale} is missing this key — copy the ${defaultLocale} value as a fallback?`,
          suggestedValue: sourceValue,
        });
      } else {
        suggestions.push({ type: 'missing', message: `${locale} is missing this key` });
      }
      continue;
    }
    if (locale !== defaultLocale && sourceValue !== undefined) {
      if (value === sourceValue) {
        suggestions.push({
          type: 'untranslated',
          message: `${locale} value is identical to the ${defaultLocale} source — possibly untranslated`,
        });
      }
      if (value.length > sourceValue.length * EXPANSION_FACTOR) {
        suggestions.push({
          type: 'expansion',
          message: `${locale} value is ${(value.length / Math.max(1, sourceValue.length)).toFixed(1)}x the source length — check UI overflow risk`,
        });
      }
    }
  }
  return suggestions;
}

export function suggestForReport(report: CoverageReport): { key: string; suggestions: Suggestion[] }[] {
  const out: { key: string; suggestions: Suggestion[] }[] = [];
  for (const k of report.keys) {
    const s = suggestForKey(report, k.key);
    if (s.length) out.push({ key: k.key, suggestions: s });
  }
  return out;
}

export type { KeyCoverage };
