import { useTranslation } from "react-i18next";
import Card from "@/components/base/Card";
import { ReportTag } from "@/pages/exams/components/ExamBadges";
import { formatDate } from "@/lib/i18nFormat";
import type { ExamRecord } from "@/types/examRecord";

function Section({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-foreground-500">{title}</h4>
      <p className="text-sm leading-relaxed text-foreground-700">{body}</p>
    </div>
  );
}

export default function ReportTab({ exam }: { exam: ExamRecord }) {
  const { t } = useTranslation();

  const meta = [
    { label: t("exam.report.patient"), value: `${exam.patientName} · ${exam.mrn}` },
    { label: t("exam.report.exam"), value: exam.examType },
    { label: t("exam.report.physician"), value: exam.physician },
    { label: t("exam.report.date"), value: formatDate(exam.performedAt) },
    { label: t("exam.report.device"), value: exam.device },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-background-200 bg-background-50 px-6 py-5">
        <div>
          <h3 className="font-heading text-lg font-bold text-foreground-950">{t("exam.report.title")}</h3>
          <p className="mt-0.5 text-xs text-foreground-500">{t("exam.report.synthetic")}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
            <i className="ri-file-text-line text-lg" aria-hidden="true" />
          </span>
          <ReportTag status={exam.reportStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-3 border-b border-background-100 px-6 py-5 sm:grid-cols-2 lg:grid-cols-3">
        {meta.map((m) => (
          <div key={m.label}>
            <p className="text-[11px] uppercase tracking-wider text-foreground-400">{m.label}</p>
            <p className="text-sm font-medium text-foreground-900">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="space-y-6 px-6 py-6">
        <Section
          title={t("exam.report.section.summary")}
          body={`${exam.examType} ${t(`eye.long.${exam.eye}`)}. ${exam.seriesCount} ${t("exam.summary.series").toLowerCase()}, ${exam.imageCount} ${t("exam.summary.images").toLowerCase()}.`}
        />
        <Section title={t("exam.report.section.quality")} body={`${t("exam.summary.quality")}: ${exam.quality}.`} />
        <Section
          title={t("exam.report.section.observations")}
          body="Structured imaging observations captured from the acquisition. This is synthetic demonstration content."
        />
        <Section
          title={t("exam.report.section.comparison")}
          body="Longitudinal comparison against the previous compatible exam is available in the Compare and RetiSync tabs."
        />
        <Section
          title={t("exam.report.section.conclusion")}
          body="Demonstration report. No diagnostic conclusion is generated in this environment."
        />
      </div>

      <div className="border-t border-background-100 px-6 py-4">
        <p className="flex items-center gap-1.5 text-[11px] text-foreground-400">
          <i className="ri-alert-line" aria-hidden="true" />
          {t("exam.report.synthetic")} — {t("exam.ai.demoNotice")}
        </p>
      </div>
    </Card>
  );
}