import messages from "./local/index";
import { SUPPORTED_LANGUAGES } from "./config";

/**
 * Result of comparing the translation dictionaries across every supported language.
 * `missingByLanguage[lang]` lists the keys that exist in at least one other
 * language but are absent in `lang`. When every array is empty the dictionaries
 * are in full parity.
 */
export interface TranslationParityReport {
  languages: string[];
  keysByLanguage: Record<string, number>;
  totalUniqueKeys: number;
  missingByLanguage: Record<string, string[]>;
  hasParity: boolean;
}

function flattenKeys(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object") return [];
  const keys: string[] = [];
  Object.entries(value as Record<string, unknown>).forEach(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === "object") {
      keys.push(...flattenKeys(child, path));
    } else {
      keys.push(path);
    }
  });
  return keys;
}

function collectKeys(): Record<string, Set<string>> {
  const sets: Record<string, Set<string>> = {};
  SUPPORTED_LANGUAGES.forEach(({ code }) => {
    const dict = messages[code]?.translation ?? {};
    sets[code] = new Set(flattenKeys(dict));
  });
  return sets;
}

/**
 * Audits key parity between all supported languages.
 *
 *   const report = auditTranslationParity();
 *   if (!report.hasParity) { ... }
 *
 * Run automatically in development (see `src/i18n/index.ts`) and usable
 * manually from the browser console: `window.__ocularI18nAudit()`.
 */
export function auditTranslationParity(): TranslationParityReport {
  const languages = SUPPORTED_LANGUAGES.map((l) => l.code);
  const keysByLanguageSets = collectKeys();

  const union = new Set<string>();
  Object.values(keysByLanguageSets).forEach((set) => set.forEach((key) => union.add(key)));
  const allKeys = Array.from(union).sort();

  const keysByLanguage: Record<string, number> = {};
  const missingByLanguage: Record<string, string[]> = {};

  languages.forEach((code) => {
    keysByLanguage[code] = keysByLanguageSets[code].size;
    missingByLanguage[code] = allKeys.filter((key) => !keysByLanguageSets[code].has(key));
  });

  return {
    languages,
    keysByLanguage,
    totalUniqueKeys: allKeys.length,
    missingByLanguage,
    hasParity: languages.every((code) => missingByLanguage[code].length === 0),
  };
}

/** Pretty-prints a parity report to the console (development aid only). */
export function logParityReport(report: TranslationParityReport): void {
  if (report.hasParity) {
    // eslint-disable-next-line no-console
    console.info(
      `[i18n] translation parity OK — ${report.totalUniqueKeys} keys in ${report.languages.join(" / ")}`,
    );
    return;
  }

  // eslint-disable-next-line no-console
  console.groupCollapsed("[i18n] translation parity FAILED");
  Object.entries(report.missingByLanguage).forEach(([lang, keys]) => {
    if (keys.length) {
      // eslint-disable-next-line no-console
      console.warn(`Missing in ${lang}:`, keys);
    }
  });
  // eslint-disable-next-line no-console
  console.groupEnd();
}