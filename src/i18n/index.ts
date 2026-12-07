import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import messages from "./local/index";
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  isSupportedLanguage,
  readStoredLanguage,
} from "./config";
import { auditTranslationParity, logParityReport } from "./audit";

const initialLanguage = readStoredLanguage();

const ns = "translation";
const codes = SUPPORTED_LANGUAGES.map((l) => l.code);

/**
 * The dictionaries are loaded as NESTED objects (see `./local/index.ts`), so we
 * rely on i18next's DEFAULT `keySeparator` (".") to resolve dotted keys such as
 * `t("app.name")`.
 */
i18n.use(initReactI18next).init({
  lng: initialLanguage,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: codes,
  defaultNS: ns,
  debug: false,
  resources: messages,
  returnNull: false,
  // Legacy JSON v3 plural suffixes (`_plural`) — the dictionaries use the
  // `key` / `key_plural` convention. Without this, i18next v21+ would only look
  // for `key_one` / `key_other`, leaving plural strings unresolved.
  compatibilityJSON: "v3",
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

// --- Hardening ------------------------------------------------------------
// Explicitly register every bundle for every supported language into the
// resource store, then re-apply the active language. This is idempotent and
// guarantees the store is populated even if the `resources` option passed to
// `init()` were ever dropped/transformed away by the build pipeline. This is
// NOT a hardcoded fallback: it re-registers the exact same dictionaries.
codes.forEach((code) => {
  const bundle = messages[code]?.[ns];
  if (bundle) {
    i18n.addResourceBundle(code, ns, bundle, true, true);
  }
});

function resolveKey(key: string, lng: string): string {
  try {
    const value = i18n.t(key, { lng });
    return typeof value === "string" ? value : String(value);
  } catch {
    return "";
  }
}

const probeKeys = [
  "app.name",
  "landing.nav.platform",
  "landing.hero.title",
  "landing.problem.title",
  "landing.core.title",
  "landing.ai.title",
  "landing.devices.title",
  "dashboard.title",
];

/** Keys that fail to resolve for a given language (value === key or empty). */
function unresolvedKeys(lng: string): string[] {
  return probeKeys.filter((key) => {
    const value = resolveKey(key, lng);
    return !value || value === key;
  });
}

// If the critical key does not resolve, re-apply the active language so the
// resource store is re-read (covers any init-order edge case).
if (unresolvedKeys(initialLanguage).length > 0) {
  codes.forEach((code) => {
    const bundle = messages[code]?.[ns];
    if (bundle) {
      i18n.addResourceBundle(code, ns, bundle, true, true);
    }
  });
  void i18n.changeLanguage(initialLanguage);
}

// Keep the document language attribute in sync on every language change.
i18n.on("languageChanged", (lng) => {
  if (typeof document !== "undefined") {
    document.documentElement.lang = isSupportedLanguage(lng) ? lng : DEFAULT_LANGUAGE;
  }
});
if (typeof document !== "undefined") {
  document.documentElement.lang = isSupportedLanguage(initialLanguage)
    ? initialLanguage
    : DEFAULT_LANGUAGE;
}

// --- Diagnostics (always on, lightweight) ---------------------------------
// Surfaces resolution problems in the console in BOTH dev and production so
// the root cause can be observed directly in the browser. Also exposes
// `window.__ocularI18nProbe` for a quick manual check.
const resourceStoreSizes: Record<string, number> = {};
codes.forEach((code) => {
  const store = (i18n.services as unknown as { resourceStore?: { data?: Record<string, unknown> } })
    ?.resourceStore?.data?.[code];
  resourceStoreSizes[code] = store ? Object.keys(store).length : 0;
});

const probeReport = {
  language: i18n.language,
  resolvedLanguage: i18n.resolvedLanguage,
  isInitialized: i18n.isInitialized,
  resourceNamespaces: Object.fromEntries(
    Object.entries(messages).map(([lng, dict]) => [lng, Object.keys(dict)]),
  ),
  resourceStoreSizes,
  samples: codes.reduce<Record<string, Record<string, string>>>((acc, code) => {
    acc[code] = Object.fromEntries(probeKeys.map((k) => [k, resolveKey(k, code)]));
    return acc;
  }, {}),
  unresolved: codes.reduce<Record<string, string[]>>((acc, code) => {
    acc[code] = unresolvedKeys(code);
    return acc;
  }, {}),
};

if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).__ocularI18nProbe = probeReport;
}

// Informational probe only in development; genuine failures are reported always.
if (import.meta.env.DEV) {
  // eslint-disable-next-line no-console
  console.log("[i18n] runtime probe", probeReport);
}

codes.forEach((code) => {
  if (probeReport.unresolved[code].length > 0) {
    // eslint-disable-next-line no-console
    console.error(`[i18n] RESOLUTION FAIL [${code}]`, probeReport.unresolved[code]);
  }
});

if (import.meta.env.DEV) {
  logParityReport(auditTranslationParity());
  if (typeof window !== "undefined") {
    (window as unknown as Record<string, unknown>).__ocularI18nAudit = auditTranslationParity;
  }
}

export default i18n;