import enUS from "./en-US/translation";
import ptBR from "./pt-BR/translation";

/**
 * Translation resources for i18next.
 *
 * Each language module exports a dictionary as a FLAT object of dotted keys
 * (e.g. `{ "app.name": "OCULAR", "landing.hero.title": "..." }`).
 *
 * Why static imports instead of `import.meta.glob`?
 * The previous implementation discovered the language files through
 * `import.meta.glob(...)`. That approach is fragile: the shape of the glob
 * results (relative vs. absolute keys, module-namespace vs. default export)
 * has changed across Vite versions. When the detection failed, the resources
 * object ended up EMPTY and i18next silently rendered every raw key
 * (`app.name`, `landing.hero.title`, ...) straight into the UI.
 *
 * Static imports are fully deterministic — no glob, no path parsing, no
 * version-dependent behavior — so the resources can NEVER be empty.
 *
 * The flat dotted dictionaries are expanded into a NESTED structure so that
 * `t("app.name")` resolves with i18next's DEFAULT keySeparator ("."), without
 * depending on any `keySeparator: false` override.
 */

type NestedDict = { [key: string]: string | NestedDict };

const dictionaries: Record<string, Record<string, string>> = {
  "en-US": enUS,
  "pt-BR": ptBR,
};

function setNested(target: NestedDict, dottedKey: string, value: string): void {
  const parts = dottedKey.split(".");
  if (parts.length === 1) {
    (target as Record<string, string>)[dottedKey] = value;
    return;
  }

  let node: NestedDict = target;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const part = parts[i];
    const current = node[part];
    // Collision guard: a leaf already exists where we need a container.
    if (typeof current === "string") return;
    if (typeof current !== "object" || current === null) node[part] = {};
    node = node[part] as NestedDict;
  }
  node[parts[parts.length - 1]] = value;
}

function toNested(flat: Record<string, string>): NestedDict {
  const nested: NestedDict = {};
  Object.entries(flat).forEach(([key, value]) => {
    if (typeof value === "string") setNested(nested, key, value);
  });
  return nested;
}

const messages: Record<string, { translation: NestedDict }> = {};
Object.entries(dictionaries).forEach(([language, flat]) => {
  messages[language] = { translation: toNested(flat) };
});

export default messages;