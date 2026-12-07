import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type AppLanguage,
  LANG_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  persistLanguage,
  readStoredLanguage,
} from "@/i18n/config";

/**
 * Central language hook. Persists the choice in localStorage so it survives
 * reloads, and keeps i18next in sync. Designed so we can later persist the
 * preference to the user profile without touching components.
 */
export function useLanguage() {
  const { i18n } = useTranslation();
  const [language, setLanguage] = useState<AppLanguage>(readStoredLanguage());

  useEffect(() => {
    const active = readStoredLanguage();
    if (i18n.language !== active) {
      void i18n.changeLanguage(active);
    }
    setLanguage(active);
  }, [i18n]);

  const changeLanguage = useCallback(
    (next: AppLanguage) => {
      if (!SUPPORTED_LANGUAGES.some((l) => l.code === next)) return;
      persistLanguage(next);
      setLanguage(next);
      void i18n.changeLanguage(next);
    },
    [i18n]
  );

  return { language, changeLanguage };
}

/** Reads the app language outside of React (services, formatters). */
export function getAppLanguage(): AppLanguage {
  return readStoredLanguage();
}

export { LANG_STORAGE_KEY };