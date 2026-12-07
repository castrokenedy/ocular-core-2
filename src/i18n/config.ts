export const LANG_STORAGE_KEY = "ocular.lang";

export const SUPPORTED_LANGUAGES = [
  { code: "en-US", short: "EN", label: "English (US)" },
  { code: "pt-BR", short: "PT", label: "Português (Brasil)" },
] as const;

export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: AppLanguage = "en-US";

export function isSupportedLanguage(value: string | null | undefined): value is AppLanguage {
  return SUPPORTED_LANGUAGES.some((l) => l.code === value);
}

/** Maps an arbitrary language tag (e.g. `pt`, `en-GB`) to a supported app language. */
export function normalizeLanguage(value: string | null | undefined): AppLanguage {
  if (isSupportedLanguage(value)) return value;
  if (value && value.toLowerCase().startsWith("pt")) return "pt-BR";
  return DEFAULT_LANGUAGE;
}

export function readStoredLanguage(): AppLanguage {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw) return normalizeLanguage(raw);
    return normalizeLanguage(window.navigator.language);
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function persistLanguage(language: AppLanguage): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, language);
  } catch {
    // ignore storage failures (private mode, etc.)
  }
}