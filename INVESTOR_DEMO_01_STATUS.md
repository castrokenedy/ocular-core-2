# OCULAR — INVESTOR DEMO 01

## Internationalization, Global UI Polish & Investor-Ready Foundation

Status: **frontend foundation delivered; build green.** No backend, API contract, auth or
tenant logic was altered. No clinical feature was added.

---

## 1. Internationalization architecture

Centralized, dictionary-based i18n built on `i18next` + `react-i18next` (already present).

```
src/i18n/
  config.ts                # supported languages, storage key, read/normalize/persist helpers
  index.ts                 # i18next init (reads stored language on boot)
  local/
    index.ts               # auto-loader (READ-ONLY) — merges every ./<lang>/*.ts
    en-US/translation.ts    # English (US) dictionary (flat, namespaced keys)
    pt-BR/translation.ts    # Português (Brasil) dictionary
src/hooks/useLanguage.ts    # React hook: current language + changeLanguage (persists)
src/lib/i18nFormat.ts       # locale-aware date/time/number formatters
```

- Every visible string is referenced by a **key** (`t("dashboard.title")`), never hardcoded
  per component, so new languages only require a new `local/<lang>/translation.ts`.
- Keys are namespaced: `nav.*`, `header.*`, `status.*`, `empty.*`, `error.*`, `demo.*`,
  `landing.*`, `auth.*`, `dashboard.*`, `patients.*`.
- Persistence: `localStorage["ocular.lang"]`. On first visit the browser language is used
  (`navigator.language`), normalized to `pt-BR` / `en-US`; default fallback is `en-US`.
- `document.documentElement.lang` is kept in sync on every change.
- Language preference is already routed through a single hook, so persisting it to the user
  profile later requires no component changes.

### Switching language
- **App shell:** header selector (`EN ▾`) — dropdown with *English (US)* / *Português (Brasil)*.
- **Landing page:** selector in the navbar (desktop inline pill, mobile in the collapsed menu).
- **Auth screens:** inline `PT | EN` pill on the form side (set the whole system to English
  before logging in).
- Dates/times use `Intl` with the active locale:
  - `pt-BR` → `05/10/2026`, `05/10/2026 às 09:42`
  - `en-US` → `Oct 05, 2026`, `Oct 05, 2026 • 9:42 AM`

## 2. Demo Mode

- Config: `src/config/demo.ts` → `DEMO_MODE`, resolved from `VITE_PUBLIC_DEMO_MODE`
  (`"true"`/`"false"`), otherwise from `__IS_PREVIEW__`.
- UI: a discreet, dismissible-free pill **“DEMO ENVIRONMENT”** in the header
  (`src/components/feature/DemoBadge.tsx`) with a hover tooltip:
  *“This environment contains synthetic patient data for demonstration purposes.”*
  Fully localized in both languages, never large or intrusive.
- Demo Mode only affects messaging — it never mutates data, hides real records, or changes calls.

## 3. Synthetic vs real data (scaffold)

- `src/lib/dataProvenance.ts` defines `DataProvenance = "real" | "synthetic"` with
  `isSynthetic`, `isReal`, and `partitionByProvenance()`.
- This establishes the contract for **INVESTOR DEMO 02** so synthetic records can be tagged and
  filtered without a later refactor. No synthetic data was introduced in this sprint.

## 4. Reusable UI foundation

- `components/base/StatusBadge.tsx` — semantic status badge (tone + icon + translated label;
  never color-only).
- `components/base/EmptyState.tsx` — professional empty state with optional action.
- `components/base/ErrorState.tsx` — standardized error with retry (never raw errors/stacks).
- `components/base/Skeleton.tsx` — `Skeleton`, `TableSkeleton`, `CardGridSkeleton`.
- `components/feature/LanguageSwitcher.tsx`, `DemoBadge.tsx`, `OrganizationSwitcher.tsx`.

## 5. Files created

- `src/i18n/config.ts`
- `src/i18n/local/en-US/translation.ts`
- `src/i18n/local/pt-BR/translation.ts`
- `src/hooks/useLanguage.ts`
- `src/lib/i18nFormat.ts`
- `src/config/demo.ts`
- `src/lib/dataProvenance.ts`
- `src/components/base/StatusBadge.tsx`
- `src/components/base/EmptyState.tsx`
- `src/components/base/ErrorState.tsx`
- `src/components/base/Skeleton.tsx`
- `src/components/feature/LanguageSwitcher.tsx`
- `src/components/feature/DemoBadge.tsx`
- `src/components/feature/OrganizationSwitcher.tsx`
- `INVESTOR_DEMO_01_STATUS.md`

## 6. Files changed

- `src/i18n/index.ts` — language detection/persistence init.
- `src/components/feature/Sidebar.tsx` — localized + regrouped (Clinical / Imaging /
  Intelligence / Operations / System). Every existing route preserved; no broken menu items.
- `src/components/feature/Header.tsx` — localized; added language switcher, demo badge and
  active-organization indicator.
- `src/pages/landing/components/Navbar.tsx`, `Hero.tsx`, `Footer.tsx`,
  `JourneySections.tsx`, `IntelligenceSections.tsx`, `PlatformSections.tsx`,
  `ValueSections.tsx`, `DemoModal.tsx` — fully localized.
- `src/pages/auth/LoginPage.tsx`, `SignupPage.tsx`, `components/AuthShell.tsx` — localized;
  language pill added; branding tagline added.
- `src/pages/dashboard/page.tsx`, `components/StatCards.tsx`, `ChartsSection.tsx`,
  `WorkQueueSection.tsx`, `ActivityAndDevices.tsx` — localized; locale-aware dates.
- `src/pages/patients/page.tsx` — localized; locale-aware dates; `TableSkeleton` / `EmptyState`
  / `ErrorState`.
- `project_plan.md` — Sprint Investor Demo 01 section.

## 7. Text still NOT internationalized (remaining scope)

These screens still contain hardcoded Portuguese strings and are queued for the next pass:

- Patient Workspace (`/patients/:id`) and its tabs/modals.
- Imaging Workspace (`/patients/:id/imaging`) inner panels (timeline, browser, viewer, compare,
  RetiSync) — labels only; no logic touched.
- Reports (`/reports`, `/reports/:id`), Report Templates.
- Work Queue, Images gallery, Viewer (`/viewer`), RetiSync, Ocular AI, Second Opinion,
  Partner Physicians.
- Devices, Connectors, Unmatched Studies, Organizations, Settings, Integrations, Marketplace.
- Patient Portal (all `/portal/*` screens).
- `lib/auth.ts` `translateAuthError()` messages and `lib/imagingStatus.ts` /
  `lib/clinicalStatus.ts` label maps (PT constants).

## 8. Screens still needing visual review

- Dashboards and lists are localized and consistent, but inner modules still use the legacy
  Card/table styling — a full card-consistency pass is pending.
- Landing long-form sections are localized but were not redesigned.

## 9. Preserved (not altered)

- All routes (`src/router/config.tsx`) — unchanged.
- Backend Functions, API contracts, RetailSync/Imaging/Gateway contracts — untouched.
- Authentication (`useAuth`, `lib/auth`, `lib/supabase`) — logic untouched; only strings changed.
- Multi-tenant context (`lib/org.ts`, `getCurrentOrgId`, `org_members`) — logic untouched.
- Imaging data path (`useOcularImaging`, `useImagingSource`, viewer/derivatives services) — untouched.

## 10. Verification

- `build_project_check`: **Build successful** (run after each work batch and at the end).
- Login/logout, org context and imaging data flows were not modified — only presentation strings.

## 11. Next sprint (not started)

**INVESTOR DEMO 02 — Exams Experience & Synthetic Clinical Dataset**: tag records with
`provenance: "synthetic"`, build the exams experience (hundreds of exams, thumbnails, advanced
filters, search/sort/pagination) and the synthetic dataset on top of the contract established here.