import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import type { ExamRecord } from "@/types/examRecord";

function Row({ label, value, ok }: { label: string; value: string; ok?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-xs text-foreground-500">{label}</span>
      <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground-900">
        {ok !== undefined && (
          <i
            className={`${ok ? "ri-checkbox-circle-fill text-emerald-500" : "ri-time-line text-amber-500"} text-[13px]`}
            aria-hidden="true"
          />
        )}
        {value}
      </span>
    </div>
  );
}

export default function OverviewTab({ exam }: { exam: ExamRecord }) {
  const { t } = useTranslation();
  const done = exam.status === "completed" || exam.status === "signed" || exam.status === "attention";
  const aiAvailable = exam.aiStatus === "analyzed" || exam.aiStatus === "available";
  const reportSigned = exam.reportStatus === "signed";

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader title={t("exam.overview.acquisition")} subtitle={exam.device} />
        <div className="divide-y divide-background-100 px-5 py-2">
          <Row label={t("exam.summary.series")} value={String(exam.seriesCount)} />
          <Row label={t("exam.summary.images")} value={String(exam.imageCount)} />
          <Row label={t("exam.summary.eye")} value={t(`eye.long.${exam.eye}`)} />
          <Row label={t("exam.summary.quality")} value={exam.quality} />
        </div>
      </Card>

      <Card>
        <CardHeader title={t("exam.overview.processing")} subtitle={t("exam.metadata.dicomStatus")} />
        <div className="divide-y divide-background-100 px-5 py-2">
          <Row label={t("exam.overview.ingested")} value={t("exam.overview.available")} ok />
          <Row label={t("exam.overview.indexed")} value={t("exam.overview.available")} ok />
          <Row label={t("exam.overview.processing")} value={done ? t("exam.overview.available") : t("exam.overview.inProgress")} ok={done} />
          <Row label={t("exam.summary.quality")} value={exam.quality} ok={exam.quality !== "Fair"} />
        </div>
      </Card>

      <Card>
        <CardHeader title={t("exam.overview.workflow")} subtitle={exam.physician} />
        <div className="divide-y divide-background-100 px-5 py-2">
          <Row label={t("exam.overview.examCompleted")} value={done ? t("exam.ai.completed") : t("exam.overview.inProgress")} ok={done} />
          <Row label={t("exam.overview.aiAvailable")} value={aiAvailable ? t("exam.ai.available") : t("exam.ai.notAvailable")} ok={aiAvailable} />
          <Row label={t("exam.overview.reportSigned")} value={reportSigned ? t("status.signed") : t("status.pending")} ok={reportSigned} />
          <Row label={t("exam.overview.retisyncAvailable")} value={t("exam.ai.available")} ok />
        </div>
      </Card>
    </div>
  );
}