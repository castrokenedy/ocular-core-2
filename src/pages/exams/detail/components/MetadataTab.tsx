import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import { useActiveOrgName } from "@/hooks/useActiveOrgName";
import { formatDate, formatTime } from "@/lib/i18nFormat";
import { DEMO_MODE } from "@/config/demo";
import type { ExamRecord } from "@/types/examRecord";

export default function MetadataTab({ exam }: { exam: ExamRecord }) {
  const { t } = useTranslation();
  const orgName = useActiveOrgName();

  const rows: { label: string; value: string; mono?: boolean }[] = [
    { label: t("exam.metadata.studyUid"), value: exam.studyInstanceUid, mono: true },
    { label: t("exam.metadata.accession"), value: exam.accessionNumber, mono: true },
    { label: t("exam.metadata.series"), value: String(exam.seriesCount) },
    { label: t("exam.metadata.instances"), value: String(exam.imageCount) },
    { label: t("exam.metadata.modality"), value: t(`modality.${exam.clinicalModality}`) },
    { label: t("exam.metadata.manufacturer"), value: exam.manufacturer },
    { label: t("exam.metadata.deviceModel"), value: exam.device },
    { label: t("exam.metadata.acquisitionDate"), value: `${formatDate(exam.performedAt)} · ${formatTime(exam.performedAt)}` },
    { label: t("exam.metadata.laterality"), value: t(`eye.long.${exam.eye}`) },
    { label: t("exam.metadata.organization"), value: orgName },
    { label: t("exam.metadata.source"), value: DEMO_MODE ? t("synthetic.badge") : "DICOM" },
    { label: t("exam.metadata.dicomStatus"), value: exam.status === "processing" ? t("status.processing") : t("status.completed") },
  ];

  return (
    <Card>
      <CardHeader title={t("exam.metadata.title")} subtitle={exam.examType} />
      <dl className="grid grid-cols-1 gap-x-8 gap-y-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <div key={r.label} className="min-w-0">
            <dt className="text-[11px] uppercase tracking-wider text-foreground-400">{r.label}</dt>
            <dd className={`truncate text-sm font-medium text-foreground-900 ${r.mono ? "font-mono text-xs" : ""}`} title={r.value}>
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}