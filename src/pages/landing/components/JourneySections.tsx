import { useTranslation } from "react-i18next";
import { OctScan, Reveal, SectionHeading } from "@/pages/landing/components/Mockups";

const OCT_IMG_1 = "https://readdy.ai/api/search-image?query=High-resolution%20optical%20coherence%20tomography%20OCT%20scan%20of%20human%20macula%20and%20retina%20showing%20detailed%20retinal%20layers%2C%20nerve%20fiber%20layer%2C%20ganglion%20cells%2C%20photoreceptors%20and%20foveal%20pit%2C%20clinical%20medical%20imaging%20with%20teal%20and%20cyan%20color%20grading%20on%20dark%20background%2C%20professional%20ophthalmology%20diagnostic%20image%2C%20sharp%20detailed%20medical%20scan%2C%20realistic%20clinical%20photography%2C%20clean%20modern%20interface%20style&width=800&height=600&seq=oct-scan-01&orientation=landscape";
const OCT_IMG_2 = "https://readdy.ai/api/search-image?query=Detailed%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20posterior%20pole%20showing%20retinal%20pigment%20epithelium%2C%20choroid%2C%20sclera%20and%20vitreoretinal%20interface%2C%20clinical%20diagnostic%20imaging%20with%20subtle%20blue-green%20tones%20on%20deep%20charcoal%20background%2C%20high-resolution%20ophthalmic%20medical%20scan%2C%20realistic%20clinical%20photography%2C%20sharp%20anatomical%20detail&width=800&height=600&seq=oct-scan-02&orientation=landscape";

/* ---------- 4. THE CHALLENGE ---------- */
const flowSteps = [
  { labelKey: "landing.problem.step.devices", icon: "ri-cpu-line" },
  { labelKey: "landing.problem.step.exams", icon: "ri-file-list-3-line" },
  { labelKey: "landing.problem.step.images", icon: "ri-image-2-line" },
  { labelKey: "landing.problem.step.patient", icon: "ri-user-line" },
  { labelKey: "landing.problem.step.analysis", icon: "ri-line-chart-line" },
  { labelKey: "landing.problem.step.report", icon: "ri-file-text-line" },
  { labelKey: "landing.problem.step.followup", icon: "ri-time-line" },
];

export function ProblemSection() {
  const { t } = useTranslation();
  return (
    <section className="border-b border-background-200 bg-background-50 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow={t("landing.problem.eyebrow")}
            title={t("landing.problem.title")}
            subtitle={t("landing.problem.subtitle")}
          />
        </Reveal>

        <Reveal delay={120}>
          <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 lg:gap-x-3">
            {flowSteps.map((s) => (
              <div key={s.labelKey} className="flex flex-col items-center text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-background-200 bg-background-50 text-foreground-500">
                  <i className={`${s.icon} text-xl`} aria-hidden="true" />
                </span>
                <span className="mt-2 text-sm font-semibold text-foreground-800">
                  {t(s.labelKey)}
                </span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 5. CLINICAL CORE ---------- */
const coreTabs = [
  "landing.core.tab.data",
  "landing.core.tab.exams",
  "landing.core.tab.images",
  "landing.core.tab.timeline",
  "landing.core.tab.reports",
  "landing.core.tab.analyses",
  "landing.core.tab.documents",
];

const coreTimeline = [
  { year: "2023", items: ["landing.modality.oct", "landing.modality.retinography"] },
  { year: "2024", items: ["landing.modality.oct", "landing.modality.angiography"] },
  { year: "2025", items: ["landing.modality.oct", "landing.modality.retinography"] },
  { year: "2026", items: ["landing.modality.oct", "Ocular AI", "RetiSync"] },
];

export function ClinicalCoreSection() {
  const { t } = useTranslation();
  return (
    <section id="plataforma" className="bg-background-100 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Ocular Clinical Core"
            title={t("landing.core.title")}
            subtitle={t("landing.core.subtitle")}
          />
        </Reveal>

        <Reveal delay={120}>
          <div className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-lg border border-background-200 bg-background-50">
            <div className="flex items-center justify-between border-b border-background-200 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-background-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-background-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-background-300" />
              </div>
              <span className="text-xs font-semibold tracking-wide text-foreground-400">
                PATIENT WORKSPACE
              </span>
              <span className="w-12" />
            </div>

            <div className="flex flex-col lg:flex-row">
              {/* Side tabs */}
              <div className="flex flex-row flex-wrap gap-1.5 border-b border-background-200 p-4 lg:w-52 lg:flex-col lg:border-b-0 lg:border-r">
                {coreTabs.map((tabKey, i) => (
                  <span
                    key={tabKey}
                    className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium ${
                      i === 0 ? "bg-primary-500 text-background-50" : "text-foreground-500"
                    }`}
                  >
                    {t(tabKey)}
                  </span>
                ))}
              </div>

              {/* Content */}
              <div className="flex-1 p-5 md:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                    JS
                  </span>
                  <div>
                    <p className="text-base font-bold text-foreground-950">João da Silva</p>
                    <p className="text-xs text-foreground-400">PT-000184 · {t("landing.core.patient.meta")}</p>
                  </div>
                  <span className="ml-auto hidden rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 sm:block">
                    {t("landing.core.badge")}
                  </span>
                </div>

                <div className="mt-6">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
                    {t("landing.core.timelineLabel")}
                  </p>
                  <div className="mt-4 space-y-5">
                    {coreTimeline.map((row, i) => (
                      <div key={row.year} className="flex items-start gap-4">
                        <span className="w-12 shrink-0 text-sm font-bold text-foreground-900">
                          {row.year}
                        </span>
                        <div className="relative flex-1">
                          {i < coreTimeline.length - 1 && (
                            <span className="absolute -left-4 top-2 h-full w-px bg-background-200" />
                          )}
                          <div className="flex flex-wrap gap-2">
                            {row.items.map((it) => (
                              <span
                                key={it}
                                className="whitespace-nowrap rounded-full border border-background-200 bg-background-50 px-3 py-1 text-xs font-medium text-foreground-600"
                              >
                                {it.startsWith("landing.") ? t(it) : it}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 6. LONGITUDINAL TIMELINE ---------- */
const timelineYears = [
  { year: "2023", tagKey: "landing.timeline.tag.baseline", kind: "oct" },
  { year: "2024", tagKey: "landing.timeline.tag.followup", kind: "fundus" },
  { year: "2025", tagKey: "landing.timeline.tag.followup", kind: "oct" },
  { year: "2026", tagKey: "landing.timeline.tag.followup", kind: "oct" },
];

export function TimelineSection() {
  const { t } = useTranslation();
  return (
    <section className="bg-background-50 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Patient Timeline"
            title={t("landing.timeline.title")}
            subtitle={t("landing.timeline.subtitle")}
          />
        </Reveal>

        <div className="mt-16 grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          {/* Timeline */}
          <Reveal>
            <div className="space-y-0">
              {timelineYears.map((entry, i) => (
                <div key={entry.year} className="flex gap-5">
                  <div className="flex flex-col items-center">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                        i === 3
                          ? "border-primary-500 bg-primary-500 text-background-50"
                          : "border-background-300 bg-background-50 text-foreground-400"
                      }`}
                    >
                      {entry.kind === "oct" ? (
                        <i className="ri-scan-line text-base" />
                      ) : (
                        <i className="ri-eye-line text-base" />
                      )}
                    </span>
                    {i < timelineYears.length - 1 && <span className="h-16 w-px bg-background-300" />}
                  </div>
                  <div className="pb-8">
                    <p className="text-lg font-bold text-foreground-950">{entry.year}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground-600">{t("landing.modality.oct")}</span>
                      <span className="rounded-full bg-secondary-100 px-2.5 py-0.5 text-xs font-semibold text-secondary-700">
                        {t(entry.tagKey)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          {/* Comparison */}
          <Reveal delay={120}>
            <div className="rounded-lg border border-background-200 bg-background-100 p-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="mb-2 text-xs font-semibold text-foreground-500">
                    {t("landing.timeline.compare.baseline")}
                  </p>
                  <OctScan className="h-40 w-full" src={OCT_IMG_1} />
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold text-foreground-500">
                    {t("landing.timeline.compare.followup")}
                  </p>
                  <OctScan className="h-40 w-full" src={OCT_IMG_2} />
                </div>
              </div>

              <div className="mt-5 rounded-md border border-primary-200 bg-primary-50 p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-100 text-primary-600">
                    <i className="ri-time-line text-base" />
                  </span>
                  <p className="text-sm font-bold text-foreground-950">{t("landing.timeline.retisync.title")}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["Smart Alignment", "ROI Analysis", "Quantitative Change"].map((f) => (
                    <span
                      key={f}
                      className="whitespace-nowrap rounded-full border border-primary-200 bg-background-50 px-3 py-1 text-xs font-medium text-primary-700"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}