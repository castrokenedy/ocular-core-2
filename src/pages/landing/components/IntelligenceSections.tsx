import { useTranslation } from "react-i18next";
import {
  FundusThumb,
  OctScan,
  Reveal,
  SectionHeading,
  StatusChip,
} from "@/pages/landing/components/Mockups";

const OCT_IMG_1 = "https://readdy.ai/api/search-image?query=High-resolution%20optical%20coherence%20tomography%20OCT%20scan%20of%20human%20macula%20and%20retina%20showing%20detailed%20retinal%20layers%2C%20nerve%20fiber%20layer%2C%20ganglion%20cells%2C%20photoreceptors%20and%20foveal%20pit%2C%20clinical%20medical%20imaging%20with%20teal%20and%20cyan%20color%20grading%20on%20dark%20background%2C%20professional%20ophthalmology%20diagnostic%20image%2C%20sharp%20detailed%20medical%20scan%2C%20realistic%20clinical%20photography%2C%20clean%20modern%20interface%20style&width=800&height=600&seq=oct-scan-01&orientation=landscape";
const OCT_IMG_2 = "https://readdy.ai/api/search-image?query=Detailed%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20posterior%20pole%20showing%20retinal%20pigment%20epithelium%2C%20choroid%2C%20sclera%20and%20vitreoretinal%20interface%2C%20clinical%20diagnostic%20imaging%20with%20subtle%20blue-green%20tones%20on%20deep%20charcoal%20background%2C%20high-resolution%20ophthalmic%20medical%20scan%2C%20realistic%20clinical%20photography%2C%20sharp%20anatomical%20detail&width=800&height=600&seq=oct-scan-02&orientation=landscape";
const FUNDUS_IMG_1 = "https://readdy.ai/api/search-image?query=High-resolution%20fundus%20photography%20of%20human%20retina%20showing%20optic%20disc%2C%20macula%2C%20retinal%20blood%20vessels%20and%20orange-red%20background%2C%20clinical%20retinography%20diagnostic%20image%20with%20natural%20warm%20tones%2C%20professional%20ophthalmology%20photograph%2C%20sharp%20detailed%20medical%20imaging%2C%20realistic%20clinical%20photography%2C%20clean%20modern%20style&width=800&height=600&seq=fundus-01&orientation=landscape";
const FUNDUS_IMG_2 = "https://readdy.ai/api/search-image?query=Professional%20fundus%20autofluorescence%20image%20of%20human%20retina%20displaying%20optic%20nerve%20head%2C%20vascular%20arcades%20and%20macular%20region%2C%20clinical%20diagnostic%20photography%20with%20warm%20amber%20and%20red%20tones%20on%20dark%20background%2C%20detailed%20ophthalmic%20medical%20image%2C%20realistic%20clinical%20photograph%2C%20high%20resolution&width=800&height=600&seq=fundus-02&orientation=landscape";

/* ---------- 7. OCULAR VIEWER ---------- */
const viewerFeatures = [
  "landing.viewer.feature.compare",
  "landing.viewer.feature.zoom",
  "landing.viewer.feature.annotations",
  "landing.viewer.feature.history",
  "landing.viewer.feature.multi",
];

export function ViewerSection() {
  const { t } = useTranslation();
  const tools = [
    { icon: "ri-contrast-drop-2-line", labelKey: "landing.viewer.tool.compare" },
    { icon: "ri-zoom-in-line", labelKey: "landing.viewer.tool.zoom" },
    { icon: "ri-edit-line", labelKey: "landing.viewer.tool.annotate" },
    { icon: "ri-history-line", labelKey: "landing.viewer.tool.history" },
    { icon: "ri-grid-line", labelKey: "landing.viewer.tool.multi" },
  ];
  const infoRows = [
    { k: "landing.viewer.info.patient", v: "João da Silva" },
    { k: "landing.viewer.info.modality", v: "OCT Macular" },
    { k: "landing.viewer.info.device", v: "Zeiss Cirrus" },
    { k: "landing.viewer.info.date", v: "23 Aug 2026" },
    { k: "landing.viewer.info.quality", v: t("landing.viewer.info.qualityGood") },
  ];

  return (
    <section className="bg-background-100 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Ocular Viewer"
            title={t("landing.viewer.title")}
            subtitle={t("landing.viewer.subtitle")}
          />
        </Reveal>

        <Reveal delay={120}>
          <div className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-lg border border-background-200 bg-background-50">
            <div className="flex items-center justify-between border-b border-background-200 px-4 py-3">
              <span className="text-xs font-semibold tracking-wide text-foreground-400">OCULAR VIEWER</span>
              <div className="flex items-center gap-2 text-xs text-foreground-500">
                <span className="font-semibold text-foreground-800">João da Silva</span>
                <span className="text-foreground-300">·</span>
                <span>OCT Macular</span>
                <span className="text-foreground-300">·</span>
                <span>23 Aug 2026</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4">
              {/* Main viewport */}
              <div className="col-span-3 p-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-foreground-500">{t("landing.viewer.od")}</span>
                      <StatusChip tone="positive">{t("landing.viewer.status.analyzed")}</StatusChip>
                    </div>
                    <OctScan className="h-44 w-full" src={OCT_IMG_1} />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-foreground-500">{t("landing.viewer.os")}</span>
                      <StatusChip tone="neutral">{t("landing.viewer.status.available")}</StatusChip>
                    </div>
                    <OctScan className="h-44 w-full" src={OCT_IMG_2} />
                  </div>
                </div>

                {/* Thumbnail strip */}
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {[
                    { side: "OD", src: OCT_IMG_1 },
                    { side: "OS", src: OCT_IMG_2 },
                    { side: "OD", src: OCT_IMG_1 },
                    { side: "OS", src: OCT_IMG_2 },
                  ].map((thumb, i) => (
                    <OctScan key={i} className="h-14 w-20 shrink-0" label={thumb.side} src={thumb.src} />
                  ))}
                </div>

                {/* Toolbar */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {tools.map((tool) => (
                    <span
                      key={tool.labelKey}
                      className="flex cursor-pointer items-center gap-1.5 rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs font-medium text-foreground-600 hover:border-primary-200 hover:text-primary-700"
                    >
                      <i className={`${tool.icon} text-sm`} />
                      {t(tool.labelKey)}
                    </span>
                  ))}
                </div>
              </div>

              {/* Side info panel */}
              <div className="border-t border-background-200 p-4 lg:border-l lg:border-t-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
                  {t("landing.viewer.info.title")}
                </p>
                <dl className="mt-3 space-y-3 text-sm">
                  {infoRows.map((row) => (
                    <div key={row.k} className="flex items-start justify-between gap-2">
                      <dt className="text-foreground-400">{t(row.k)}</dt>
                      <dd className="text-right font-medium text-foreground-800">{row.v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={160}>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {viewerFeatures.map((f) => (
              <span
                key={f}
                className="whitespace-nowrap rounded-full border border-background-200 bg-background-50 px-4 py-1.5 text-sm font-medium text-foreground-600"
              >
                {t(f)}
              </span>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 8. RETISYNC ---------- */
const retisyncSteps = [
  "landing.retisync.compare.baseline",
  "Smart Alignment",
  "ROI",
  "landing.retisync.step.compare",
  "landing.retisync.compare.followup",
];

export function RetiSyncSection() {
  const { t } = useTranslation();
  return (
    <section id="retisync" className="bg-background-50 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="RetiSync"
            title={t("landing.retisync.title")}
            subtitle={t("landing.retisync.subtitle")}
          />
        </Reveal>

        <Reveal delay={120}>
          <div className="mx-auto mt-14 max-w-4xl rounded-lg border border-background-200 bg-background-100 p-6 md:p-8">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-foreground-500">
                  {t("landing.retisync.compare.baseline")}
                </p>
                <FundusThumb className="h-40 w-full" src={FUNDUS_IMG_1} />
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold text-foreground-500">
                  {t("landing.retisync.compare.followup")}
                </p>
                <FundusThumb className="h-40 w-full" src={FUNDUS_IMG_2} />
              </div>
            </div>

            {/* Flow */}
            <div className="mt-6 flex flex-col items-center gap-2 sm:flex-row sm:items-center sm:justify-between">
              {retisyncSteps.map((step, i) => (
                <div key={step} className="flex flex-1 flex-col items-center gap-2 sm:flex-row">
                  <span
                    className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                      i === 0 || i === retisyncSteps.length - 1
                        ? "bg-primary-500 text-background-50"
                        : "border border-background-300 bg-background-50 text-foreground-600"
                    }`}
                  >
                    {step.startsWith("landing.") ? t(step) : step}
                  </span>
                  {i < retisyncSteps.length - 1 && (
                    <span className="hidden text-foreground-300 sm:block">
                      <i className="ri-arrow-down-line" />
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-8 flex justify-center">
              <a
                href="#recursos"
                className="whitespace-nowrap inline-flex items-center gap-2 rounded-md border border-primary-300 px-6 py-2.5 text-sm font-semibold text-primary-700 hover:bg-primary-50"
              >
                {t("landing.retisync.cta")}
                <i className="ri-arrow-right-line" />
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 9. OCULAR AI ---------- */
const aiFlow = [
  "landing.ai.flow.image",
  "landing.ai.flow.quality",
  "landing.ai.flow.analysis",
  "landing.ai.flow.findings",
  "landing.ai.flow.review",
];

const aiCards = [
  { icon: "ri-image-line", titleKey: "landing.ai.card1.title", descKey: "landing.ai.card1.desc" },
  { icon: "ri-focus-2-line", titleKey: "landing.ai.card2.title", descKey: "landing.ai.card2.desc" },
  { icon: "ri-search-eye-line", titleKey: "landing.ai.card3.title", descKey: "landing.ai.card3.desc" },
  { icon: "ri-user-star-line", titleKey: "landing.ai.card4.title", descKey: "landing.ai.card4.desc" },
];

export function OcularAISection() {
  const { t } = useTranslation();
  return (
    <section id="ocular-ai" className="bg-background-100 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Ocular AI"
            title={t("landing.ai.title")}
            subtitle={t("landing.ai.subtitle")}
          />
        </Reveal>

        <Reveal delay={120}>
          <div className="mx-auto mt-14 max-w-4xl rounded-lg border border-background-200 bg-background-50 p-6 md:p-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2.5">
                <OctScan className="h-40 w-full" label={t("landing.ai.flow.image")} src={OCT_IMG_1} />
                <FundusThumb className="h-40 w-full" label={t("landing.modality.retinography")} src={FUNDUS_IMG_1} />
              </div>
              <div className="flex flex-col justify-center space-y-3">
                {aiFlow.map((step, i) => (
                  <div key={step} className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        i === aiFlow.length - 1
                          ? "bg-primary-500 text-background-50"
                          : "bg-background-100 text-foreground-500"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="text-sm font-medium text-foreground-800">{t(step)}</span>
                    {i < aiFlow.length - 1 && (
                      <span className="ml-auto text-foreground-300">
                        <i className="ri-arrow-down-line" />
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-6 rounded-md bg-secondary-50 px-4 py-3 text-sm text-foreground-600">
              <i className="ri-information-line mr-1.5 text-secondary-600" />
              {t("landing.ai.note")}
            </p>
          </div>
        </Reveal>

        <Reveal delay={160}>
          <div className="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {aiCards.map((card) => (
              <div key={card.titleKey} className="rounded-lg border border-background-200 bg-background-50 p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-100 text-accent-600">
                  <i className={`${card.icon} text-lg`} />
                </span>
                <h3 className="mt-4 text-sm font-bold text-foreground-950">{t(card.titleKey)}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-foreground-500">{t(card.descKey)}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}