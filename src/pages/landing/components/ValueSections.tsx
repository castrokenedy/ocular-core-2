import { useTranslation } from "react-i18next";
import { useDemoModal } from "@/pages/landing/components/DemoModal";
import { OctScan, Reveal, SectionHeading } from "@/pages/landing/components/Mockups";

/* ---------- 14. ARCHITECTURE / CAPACITY ---------- */
const capabilities = [
  { n: "01", titleKey: "landing.capacity.1.title", descKey: "landing.capacity.1.desc" },
  { n: "02", titleKey: "landing.capacity.2.title", descKey: "landing.capacity.2.desc" },
  { n: "03", titleKey: "landing.capacity.3.title", descKey: "landing.capacity.3.desc" },
  { n: "04", titleKey: "landing.capacity.4.title", descKey: "landing.capacity.4.desc" },
];

export function CapacitySection() {
  const { t } = useTranslation();
  return (
    <section className="border-y border-background-200 bg-background-50">
      <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <Reveal>
          <SectionHeading eyebrow={t("landing.capacity.eyebrow")} title={t("landing.capacity.title")} />
        </Reveal>
        <Reveal delay={120}>
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {capabilities.map((c) => (
              <div key={c.n} className="rounded-lg border border-background-200 bg-background-50 p-6">
                <span className="font-heading text-3xl font-extrabold text-primary-200">{c.n}</span>
                <h3 className="mt-3 font-heading text-base font-bold text-foreground-950">{t(c.titleKey)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-foreground-500">{t(c.descKey)}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 15. FEATURES ---------- */
const features = [
  { icon: "ri-database-2-line", titleKey: "landing.features.f1.title", descKey: "landing.features.f1.desc" },
  { icon: "ri-eye-line", titleKey: "landing.features.f2.title", descKey: "landing.features.f2.desc" },
  { icon: "ri-time-line", titleKey: "landing.features.f3.title", descKey: "landing.features.f3.desc" },
  { icon: "ri-line-chart-line", titleKey: "landing.features.f4.title", descKey: "landing.features.f4.desc" },
  { icon: "ri-brain-line", titleKey: "landing.features.f5.title", descKey: "landing.features.f5.desc" },
  { icon: "ri-cpu-line", titleKey: "landing.features.f6.title", descKey: "landing.features.f6.desc" },
  { icon: "ri-file-text-line", titleKey: "landing.features.f7.title", descKey: "landing.features.f7.desc" },
  { icon: "ri-building-2-line", titleKey: "landing.features.f8.title", descKey: "landing.features.f8.desc" },
];

export function FeaturesSection() {
  const { t } = useTranslation();
  return (
    <section id="recursos" className="bg-background-100 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow={t("landing.nav.features")}
            title={t("landing.features.title")}
            subtitle={t("landing.features.subtitle")}
          />
        </Reveal>

        <Reveal delay={120}>
          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div
                key={f.titleKey}
                className="group rounded-lg border border-background-200 bg-background-50 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-200"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-100 text-primary-600">
                  <i className={`${f.icon} text-xl`} />
                </span>
                <h3 className="mt-5 font-heading text-base font-bold text-foreground-950">{t(f.titleKey)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground-500">{t(f.descKey)}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 16. PRINCIPLES ---------- */
const principles = [
  { icon: "ri-stethoscope-line", labelKey: "landing.principles.p1" },
  { icon: "ri-tools-line", labelKey: "landing.principles.p2" },
  { icon: "ri-brain-line", labelKey: "landing.principles.p3" },
  { icon: "ri-git-merge-line", labelKey: "landing.principles.p4" },
];

export function PrinciplesSection() {
  const { t } = useTranslation();
  return (
    <section className="bg-background-50 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow={t("landing.principles.p2")}
            title={t("landing.principles.title")}
            subtitle={t("landing.principles.subtitle")}
          />
        </Reveal>

        <Reveal delay={120}>
          <div className="mt-14 flex flex-col items-center justify-center gap-4 sm:flex-row sm:flex-wrap">
            {principles.map((p, i) => (
              <div key={p.labelKey} className="flex items-center gap-4 sm:gap-6">
                <div className="flex flex-col items-center gap-2 rounded-lg border border-background-200 bg-background-100 px-6 py-5 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-100 text-accent-600">
                    <i className={`${p.icon} text-xl`} />
                  </span>
                  <span className="whitespace-nowrap text-sm font-semibold text-foreground-800">
                    {t(p.labelKey)}
                  </span>
                </div>
                {i < principles.length - 1 && (
                  <span className="hidden font-heading text-2xl text-foreground-300 sm:block">+</span>
                )}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 17. FINAL CTA ---------- */
export function FinalCta() {
  const { openDemo } = useDemoModal();
  const { t } = useTranslation();
  return (
    <section className="relative overflow-hidden bg-primary-950">
      <div className="absolute inset-0 opacity-10">
        <div className="mx-auto grid h-full max-w-5xl grid-cols-3 gap-4 p-8">
          {Array.from({ length: 9 }).map((_, i) => (
            <OctScan key={i} className="h-full min-h-[60px] w-full" />
          ))}
        </div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-primary-950/40 to-primary-950/90" />

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-24 text-center md:px-6 md:py-32">
        <h2 className="mx-auto max-w-3xl font-heading text-3xl font-bold leading-tight text-background-50 md:text-4xl lg:text-5xl">
          {t("landing.cta.title")}
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base text-background-50/75 md:text-lg">
          {t("landing.cta.subtitle")}
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={openDemo}
            className="whitespace-nowrap flex w-full items-center justify-center gap-2 rounded-md bg-primary-500 px-7 py-3 text-sm font-semibold text-background-50 hover:bg-primary-600 sm:w-auto"
          >
            {t("landing.hero.ctaPrimary")}
            <i className="ri-arrow-right-line" />
          </button>
          <a
            href="#ecossistema"
            className="whitespace-nowrap flex w-full items-center justify-center gap-2 rounded-md border border-background-50/25 bg-background-50/10 px-7 py-3 text-sm font-semibold text-background-50 backdrop-blur hover:bg-background-50/20 sm:w-auto"
          >
            {t("landing.cta.secondary")}
          </a>
        </div>
      </div>
    </section>
  );
}