import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import EmptyState from "@/components/base/EmptyState";
import ExamVisual from "@/components/feature/ExamVisual";
import { formatDate, formatTime } from "@/lib/i18nFormat";
import type { ExamRecord } from "@/types/examRecord";

type Eye = "OD" | "OS";

function Panel({
  exam,
  roleKey,
  eye,
}: {
  exam: ExamRecord;
  roleKey: "current" | "previous";
  eye: Eye;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex-1 rounded-lg border border-background-200 bg-background-50 p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
            roleKey === "current" ? "bg-primary-100 text-primary-700" : "bg-secondary-100 text-secondary-700"
          }`}
        >
          {t(`exam.compare.${roleKey}`)}
        </span>
        <span className="rounded bg-background-100 px-2 py-0.5 text-[11px] font-bold text-foreground-700">
          {t(`eye.${eye}`)}
        </span>
      </div>
      <p className="mb-2 flex items-baseline gap-1.5 text-sm font-bold text-foreground-950">
        {formatDate(exam.performedAt)}
        <span className="text-[11px] font-medium text-foreground-400">{formatTime(exam.performedAt)}</span>
      </p>
      <div className="aspect-[4/3] w-full overflow-hidden rounded-md border border-background-200 bg-foreground-950">
        <ExamVisual exam={exam} eye={eye} fit="contain" />
      </div>
      <p className="mt-2 truncate text-xs text-foreground-500">
        {exam.examType} · {exam.device}
      </p>
    </div>
  );
}

interface CompareTabProps {
  exam: ExamRecord;
  previous: ExamRecord | null;
  onGoToRetisync?: () => void;
}

export default function CompareTab({ exam, previous, onGoToRetisync }: CompareTabProps) {
  const { t } = useTranslation();
  const [eye, setEye] = useState<Eye>(exam.eye === "OS" ? "OS" : "OD");

  if (!previous) {
    return (
      <Card>
        <EmptyState icon="ri-history-line" title={t("exam.compare.noPrevious")} />
      </Card>
    );
  }

  const days = Math.max(
    0,
    Math.round((new Date(exam.performedAt).getTime() - new Date(previous.performedAt).getTime()) / 86_400_000)
  );
  const showEyeToggle = exam.eye === "OU";

  return (
    <Card>
      <CardHeader
        title={t("exam.compare.title")}
        subtitle={`${exam.examType} · ${t("exam.compare.days", { count: days })}`}
        action={
          <Link
            to={`/viewer?patientId=${exam.patientId}&examId=${exam.id}`}
            className="flex items-center gap-1 whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-focus-3-line" aria-hidden="true" /> {t("exam.compare.openFull")}
          </Link>
        }
      />
      <div className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {showEyeToggle ? (
            <div className="flex items-center gap-1 rounded-full border border-background-200 p-1">
              {(["OD", "OS"] as Eye[]).map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEye(e)}
                  className={`min-w-[46px] whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    eye === e ? "bg-primary-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-xs text-foreground-500">{t(`eye.long.${exam.eye}`)}</span>
          )}

          {onGoToRetisync && (
            <button
              type="button"
              onClick={onGoToRetisync}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-accent-300 bg-accent-50 px-3 py-1.5 text-xs font-semibold text-accent-700 hover:bg-accent-100"
            >
              <i className="ri-time-line" aria-hidden="true" /> {t("exam.compare.openRetisync")}
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Panel exam={previous} roleKey="previous" eye={eye} />
          <Panel exam={exam} roleKey="current" eye={eye} />
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-foreground-400">
          <i className="ri-information-line" aria-hidden="true" />
          {t("exam.compare.note")}
        </p>
      </div>
    </Card>
  );
}