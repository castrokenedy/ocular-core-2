import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import EmptyState from "@/components/base/EmptyState";
import ExamVisual from "@/components/feature/ExamVisual";
import type { ExamRecord, ExamSeriesRecord } from "@/types/examRecord";

export default function ImagesTab({ exam, series }: { exam: ExamRecord; series: ExamSeriesRecord[] }) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string | null>(series[0]?.id ?? null);
  const selected = series.find((s) => s.id === selectedId) ?? series[0] ?? null;

  if (series.length === 0) {
    return (
      <Card>
        <EmptyState icon="ri-image-2-line" title={t("exam.images.empty")} />
      </Card>
    );
  }

  const meta = selected
    ? [
        { icon: "ri-eye-line", label: t("exam.images.laterality"), value: t(`eye.${selected.eye}`) },
        { icon: "ri-stack-line", label: t("exam.images.seriesLabel"), value: String(selected.imageCount) },
        { icon: "ri-list-check-2", label: t("exam.images.modality"), value: selected.modalityCode },
        { icon: "ri-cpu-line", label: t("exam.images.acquisition"), value: exam.device },
        { icon: "ri-shield-star-line", label: t("exam.images.quality"), value: exam.quality },
      ]
    : [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader
          title={selected?.label ?? t("exam.images.title")}
          subtitle={t("exam.images.subtitle")}
          action={
            <Link
              to={`/viewer?patientId=${exam.patientId}&examId=${exam.id}`}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
              title={t("exam.images.viewerHint")}
            >
              <i className="ri-focus-3-line" aria-hidden="true" /> {t("exam.images.openViewer")}
            </Link>
          }
        />
        <div className="p-4">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-background-200 bg-foreground-950">
            {selected && <ExamVisual exam={exam} eye={selected.eye} fit="contain" />}
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {meta.map((m) => (
              <div key={m.label} className="rounded-md border border-background-200 bg-background-50 px-3 py-2">
                <dt className="flex items-center gap-1 truncate text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
                  <i className={m.icon} aria-hidden="true" /> {m.label}
                </dt>
                <dd className="mt-0.5 truncate text-xs font-semibold text-foreground-900">{m.value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-foreground-400">
            <i className="ri-information-line" aria-hidden="true" />
            {t("synthetic.visualNote")}
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("exam.images.title")} subtitle={t("exam.images.selectHint")} />
        <ul className="divide-y divide-background-100">
          {series.map((s) => {
            const active = s.id === selected?.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                    active ? "bg-primary-50" : "hover:bg-background-50"
                  }`}
                >
                  <span className="h-12 w-16 shrink-0 overflow-hidden rounded border border-background-200 bg-foreground-950">
                    <ExamVisual exam={exam} eye={s.eye} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-xs font-semibold ${
                        active ? "text-primary-700" : "text-foreground-900"
                      }`}
                    >
                      {s.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-foreground-400">
                      {t(`eye.${s.eye}`)} · {t("exam.images.count", { count: s.imageCount })} · {s.modalityCode}
                    </span>
                  </span>
                  {active && <i className="ri-check-line text-primary-600" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}