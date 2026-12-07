import i18n from "@/i18n";
import { getAppLanguage } from "@/hooks/useLanguage";

/** Maps an app language to a BCP-47 locale understood by Intl. */
export function localeFor(language?: string): string {
  const lang = language ?? getAppLanguage();
  return lang === "pt-BR" ? "pt-BR" : "en-US";
}

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Locale-aware date, centralized for the whole app.
 *  - pt-BR → 05 OUT 2026
 *  - en-US → OCT 05, 2026
 *
 * Dates are formatted in UTC on purpose: clinical acquisition timestamps and
 * date-only values (e.g. `last_exam`) must render identically everywhere. Without
 * a fixed zone, a date-only value parsed as UTC midnight shifts back one day in
 * negative-offset locales, producing a 04 vs 05 mismatch.
 */
export function formatDate(
  value: string | number | Date | null | undefined,
  language?: string
): string {
  const d = toDate(value);
  if (!d) return "—";
  const locale = localeFor(language);
  const parts = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(d);

  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const month = (parts.find((p) => p.type === "month")?.value ?? "")
    .replace(/\./g, "")
    .toUpperCase();
  const year = parts.find((p) => p.type === "year")?.value ?? "";

  // pt-BR → day month year · en-US → month day, year
  return locale === "pt-BR" ? `${day} ${month} ${year}` : `${month} ${day}, ${year}`;
}

/** Locale-aware time: pt-BR → 09:42 · en-US → 9:42 AM */
export function formatTime(
  value: string | number | Date | null | undefined,
  language?: string
): string {
  const d = toDate(value);
  if (!d) return "—";
  const locale = localeFor(language);
  return new Intl.DateTimeFormat(locale, {
    hour: locale === "pt-BR" ? "2-digit" : "numeric",
    minute: "2-digit",
    hour12: locale !== "pt-BR",
    timeZone: "UTC",
  }).format(d);
}

/**
 * Locale-aware date + time.
 *  - pt-BR → 05 OUT 2026 às 09:42
 *  - en-US → OCT 05, 2026 • 9:42 AM
 */
export function formatDateTime(
  value: string | number | Date | null | undefined,
  language?: string
): string {
  const d = toDate(value);
  if (!d) return "—";
  const locale = localeFor(language);
  const separator = locale === "pt-BR" ? " às " : " • ";
  return `${formatDate(d, language)}${separator}${formatTime(d, language)}`;
}

export function formatNumber(
  value: number | null | undefined,
  language?: string,
  options?: Intl.NumberFormatOptions
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(localeFor(language), options).format(value);
}

/**
 * Centralized pluralization. Resolves an i18next key using the `count` option so
 * the dictionary can provide the correct singular/plural form
 * (e.g. `1 item` / `2 itens`, `1 objeto` / `2 objetos`, `1 exame` / `2 exames`).
 * The dictionaries use the `key` / `key_plural` convention (compatibilityJSON v3).
 */
export function tCount(
  key: string,
  count: number,
  options?: Record<string, unknown>
): string {
  return i18n.t(key, { count, ...(options ?? {}) }) as string;
}