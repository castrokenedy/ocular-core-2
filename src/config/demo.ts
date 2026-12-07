/**
 * Demo Mode configuration.
 *
 * Resolution order:
 *  1. `VITE_PUBLIC_DEMO_MODE` ("true"/"false") — explicit override per environment.
 *  2. `__IS_PREVIEW__` — preview environments are treated as demo by default.
 *  3. Falls back to `false`.
 *
 * Demo Mode only affects what the UI *communicates* (a discreet banner). It never
 * mutates data, never hides real records automatically, and never changes API calls.
 * The synthetic-vs-real distinction is carried by `src/lib/dataProvenance.ts`.
 */
const envFlag = import.meta.env.VITE_PUBLIC_DEMO_MODE as string | undefined;

function resolveDemoMode(): boolean {
  if (envFlag === "true") return true;
  if (envFlag === "false") return false;
  try {
    return Boolean(__IS_PREVIEW__);
  } catch {
    return false;
  }
}

export const DEMO_MODE = resolveDemoMode();