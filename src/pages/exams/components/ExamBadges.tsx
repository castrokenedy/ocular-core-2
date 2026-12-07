import { useTranslation } from "react-i18next";
import StatusBadge from "@/components/base/StatusBadge";
import type { AiUiStatus, ExamUiStatus, ReportUiStatus } from "@/types/examRecord";

const reportTone: Record<ReportUiStatus, "success" | "warning" | "secondary" | "neutral"> = {
  signed: "success",
  review: "warning",
  draft: "secondary",
  pending: "neutral",
};

const aiTone: Record<AiUiStatus, "accent" | "secondary" | "neutral"> = {
  analyzed: "accent",
  processing: "secondary",
  available: "secondary",
  none: "neutral",
};

const toneClass = {
  accent: "bg-accent-100 text-accent-800",
  secondary: "bg-secondary-100 text-secondary-800",
  neutral: "bg-background-200 text-foreground-700",
  success: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
};

export function ExamStatusTag({ status }: { status: ExamUiStatus }) {
  return <StatusBadge status={status as never} />;
}

export function AiTag({ status }: { status: AiUiStatus }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneClass[aiTone[status]]}`}
    >
      <i
        className={`${status === "analyzed" ? "ri-brain-line" : status === "processing" ? "ri-loader-4-line animate-spin" : "ri-sparkling-line"} text-[13px]`}
        aria-hidden="true"
      />
      {t(`aiStatus.${status}`)}
    </span>
  );
}

export function ReportTag({ status }: { status: ReportUiStatus }) {
  const { t } = useTranslation();
  const icon =
    status === "signed" ? "ri-shield-check-line" : status === "review" ? "ri-eye-line" : status === "draft" ? "ri-draft-line" : "ri-time-line";
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneClass[reportTone[status]]}`}
    >
      <i className={`${icon} text-[13px]`} aria-hidden="true" />
      {t(`reportStatus.${status}`)}
    </span>
  );
}