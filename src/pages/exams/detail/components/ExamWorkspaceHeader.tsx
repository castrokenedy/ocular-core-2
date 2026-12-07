import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ExamVisual from "@/components/feature/ExamVisual";
import { formatDate, formatTime } from "@/lib/i18nFormat";
import { DEMO_MODE } from "@/config/demo";
import type { ExamRecord } from "@/types/examRecord";
import { ExamStatusTag } from "@/pages/exams/components/ExamBadges";

export default function ExamWorkspaceHeader({ exam }: { exam: ExamRecord }) {
  const { t } = useTranslation();
  const initial = exam.patientName.split(" ").map((n) => n[0]).slice(0, 2).join("");

  return (
    <div className="mb-5 overflow-hidden rounded-xl border border-background-200 bg-gradient-to-br from-primary-50/80 via-background-50 to-accent-50/50">
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between lg:p-6">
        <div className="flex items-start gap-4">
          <span className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-background-200 bg-foreground-950">
            <ExamVisual exam={exam} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-xl font-bold text-foreground-950">{exam.examType}</h2>
              <ExamStatusTag status={exam.status} />
              {DEMO_MODE && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  {t("synthetic.badge")}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-foreground-500">
              {t(`eye.long.${exam.eye}`)} · {formatDate(exam.performedAt)} · {formatTime(exam.performedAt)}
            </p>

            <dl className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-background-100 text-foreground-400">
                  <i className="ri-user-3-line text-sm" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">{t("exam.report.patient")}</dt>
                  <dd className="text-xs font-semibold text-foreground-900">
                    <Link to={`/patients/${exam.patientId}`} className="hover:text-primary-600">{exam.patientName}</Link>
                    <span className="ml-1.5 font-mono text-[11px] font-normal text-foreground-400">{exam.mrn}</span>
                  </dd>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-background-100 text-foreground-400">
                  <i className="ri-cpu-line text-sm" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">{t("exam.report.device")}</dt>
                  <dd className="text-xs font-semibold text-foreground-900">{exam.device}</dd>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-background-100 text-foreground-400">
                  <i className="ri-stethoscope-line text-sm" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">{t("exam.report.physician")}</dt>
                  <dd className="text-xs font-semibold text-foreground-900">{exam.physician}</dd>
                </div>
              </div>
            </dl>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="flex items-center gap-3 rounded-lg border border-background-200 bg-background-50 px-3 py-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
              {initial}
            </span>
            <div className="leading-tight">
              <p className="text-[10px] uppercase tracking-wider text-foreground-400">{t("exam.summary.series")}</p>
              <p className="text-sm font-bold text-foreground-900">{exam.seriesCount} · {exam.imageCount} {t("exam.summary.images").toLowerCase()}</p>
            </div>
          </span>
        </div>
      </div>
    </div>
  );
}