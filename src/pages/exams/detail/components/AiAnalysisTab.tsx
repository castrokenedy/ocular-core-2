import { useState } from "react";
import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import ExamVisual from "@/components/feature/ExamVisual";
import { formatDate } from "@/lib/i18nFormat";
import type { ExamRecord } from "@/types/examRecord";

type Eye = "OD" | "OS";

function Metric({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="rounded-lg border border-background-200 bg-background-50 p-4">
      <p className="text-[11px] font-medium uppercase tracking-wider text-foreground-400">{label}</p>
      <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-foreground-900">
        <i
          className={`${ok ? "ri-checkbox-circle-fill text-emerald-500" : "ri-time-line text-amber-500"} text-base`}
          aria-hidden="true"
        />
        {value}
      </p>
    </div>
  );
}

export default function AiAnalysisTab({ exam }: { exam: ExamRecord }) {
  const { t } = useTranslation();
  const [eye, setEye] = useState<Eye>("OD");
  const analyzed = exam.aiStatus === "analyzed" || exam.aiStatus === "available";
  const quality = exam.aiScore ?? 95;
  const showEyeToggle = exam.eye === "OU";

  // Semantics kept strictly demonstrative: no claim of real clinical processing.
  const metrics = [
    { label: t("exam.ai.imageQuality"), value: t("exam.ai.qualityDemoScore", { score: quality }), ok: quality >= 85 },
    { label: t("exam.ai.retinalStructures"), value: t("exam.ai.demoVisualization"), ok: analyzed },
    { label: t("exam.ai.segmentation"), value: t("exam.ai.demoOverlay"), ok: analyzed },
    { label: t("exam.ai.alignment"), value: t("exam.ai.demoVisualization"), ok: analyzed },
    { label: t("exam.ai.longitudinal"), value: t("exam.ai.available"), ok: true },
    { label: t("exam.ai.versionLabel"), value: t("exam.ai.syntheticPipeline"), ok: true },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-accent-200 bg-accent-50/60 px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-100 text-accent-700">
          <i className="ri-brain-line text-lg" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground-950">{t("exam.ai.title")}</h3>
          <p className="text-[11px] text-foreground-500">{t("exam.ai.demoNotice")}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title={t("exam.ai.overlay")}
            subtitle={t("exam.ai.overlayHint")}
            action={
              showEyeToggle ? (
                <div className="flex items-center gap-1 rounded-full border border-background-200 p-1">
                  {(["OD", "OS"] as Eye[]).map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setEye(e)}
                      className={`min-w-[46px] whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        eye === e ? "bg-accent-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              ) : undefined
            }
          />
          <div className="p-4">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-background-200 bg-foreground-950">
              <ExamVisual exam={exam} eye={eye} fit="contain" />

              {/* Segmentation contour (demonstration overlay) */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[44%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-dashed border-accent-400/80" />
              {/* Foveal reference ellipse */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[15%] w-[21%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-primary-400/80" />
              {/* Region of interest */}
              <div className="pointer-events-none absolute right-[13%] top-[16%] h-[28%] w-[24%] rounded border border-primary-400/70">
                <span className="absolute -top-5 left-0 rounded bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-background-50">
                  {t("exam.retisync.roi")}
                </span>
              </div>

              <span className="absolute left-2 top-2 flex items-center gap-1 rounded bg-foreground-950/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-background-50">
                <i className="ri-brain-line" aria-hidden="true" /> {t("exam.ai.overlay")}
              </span>
            </div>

            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-foreground-400">
              <i className="ri-information-line" aria-hidden="true" />
              {t("exam.ai.overlayHint")}
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title={t("exam.ai.title")}
            subtitle={`${formatDate(exam.performedAt)} · ${exam.device}`}
          />
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {metrics.map((m) => (
              <Metric key={m.label} label={m.label} value={m.value} ok={m.ok} />
            ))}
          </div>
          <div className="border-t border-background-100 px-4 py-3">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground-500">
              <i className="ri-shield-check-line text-accent-600" aria-hidden="true" />
              {t("exam.ai.safety")}
            </span>
          </div>
        </Card>
      </div>

      <p className="flex items-center gap-1.5 px-1 text-[11px] text-foreground-400">
        <i className="ri-alert-line" aria-hidden="true" />
        {t("exam.ai.safety")}
      </p>
    </div>
  );
}