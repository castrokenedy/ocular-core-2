import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card, { CardHeader } from "@/components/base/Card";
import Badge from "@/components/base/Badge";

const detections = [
  { key: "dr", confidence: 94, enabled: true },
  { key: "amd", confidence: 91, enabled: true },
  { key: "glaucoma", confidence: 88, enabled: true },
  { key: "hypertensive", confidence: 82, enabled: true },
  { key: "rvo", confidence: 86, enabled: false },
];

const analyses = [
  { id: "a1", patient: "Michael Thompson", modality: "OCT", resultKey: "noChange", timeKey: "minutes", count: 12, confidence: 96 },
  { id: "a2", patient: "Robert Miller", modality: "VISUAL_FIELD", resultKey: "scotoma", timeKey: "hour", count: 1, confidence: 89 },
  { id: "a3", patient: "Sarah Williams", modality: "FUNDUS", resultKey: "leakage", timeKey: "hour", count: 2, confidence: 92 },
  { id: "a4", patient: "Robert Miller", modality: "OCT", resultKey: "thinning", timeKey: "hour", count: 3, confidence: 84 },
];

export default function OcularAI() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader
        crumbs={[{ label: t("ocularai.breadcrumb.imaging") }, { label: t("ocularai.title") }]}
        title={t("ocularai.title")}
        subtitle={t("ocularai.subtitle")}
        actions={
          <button className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600">
            <i className="ri-brain-line mr-1.5" aria-hidden="true" /> {t("ocularai.run")}
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={t("ocularai.models.title")} subtitle={t("ocularai.models.subtitle")} />
          <ul className="divide-y divide-background-100">
            {detections.map((d) => (
              <li key={d.key} className="flex items-center gap-3 px-5 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent-100 text-accent-700">
                  <i className="ri-brain-line" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground-900">{t(`ocularai.detection.${d.key}`)}</p>
                  <p className="text-xs text-foreground-500">
                    {t("ocularai.models.threshold", { value: d.confidence })}
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={d.enabled}
                  aria-label={t(`ocularai.detection.${d.key}`)}
                  className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                    d.enabled ? "bg-primary-500" : "bg-background-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-background-50 transition-transform ${
                      d.enabled ? "translate-x-4" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title={t("ocularai.recent.title")} subtitle={t("ocularai.recent.subtitle")} />
          <ul className="divide-y divide-background-100">
            {analyses.map((a) => (
              <li key={a.id} className="px-5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground-900">{a.patient}</p>
                  <Badge tone="accent">{a.confidence}%</Badge>
                </div>
                <p className="mt-0.5 text-xs text-foreground-500">
                  {t(`modality.${a.modality}`)} · {t(`ocularai.result.${a.resultKey}`)}
                </p>
                <p className="mt-0.5 text-[11px] text-foreground-400">
                  {t(`ocularai.time.${a.timeKey}`, { count: a.count })}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-lg border border-accent-200 bg-accent-50/60 px-4 py-3 text-xs text-accent-900">
        <i className="ri-information-line mt-0.5 shrink-0" aria-hidden="true" />
        <span>{t("ocularai.note")}</span>
      </p>
    </div>
  );
}