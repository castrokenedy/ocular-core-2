import { useTranslation } from "react-i18next";
import type { Exam } from "@/types/clinical";

interface Props {
  exams: Exam[];
}

/**
 * Compact imaging/report summary for the Patient Workspace overview.
 * All figures are derived from the exams already loaded for this patient.
 */
export default function PatientSummaryStats({ exams }: Props) {
  const { t } = useTranslation();

  const total = exams.length;
  const studies = new Set(exams.map((e) => e.study_instance_uid).filter(Boolean)).size || total;
  const signed = exams.filter((e) => e.report_status === "signed").length;
  const ai = exams.filter((e) => e.ai_status && e.ai_status !== "none").length;

  const items = [
    { label: t("patient.summary.totalExams"), value: total, icon: "ri-scan-2-line", tone: "primary" },
    { label: t("patient.summary.imagingStudies"), value: studies, icon: "ri-folder-2-line", tone: "secondary" },
    { label: t("patient.summary.signedReports"), value: signed, icon: "ri-shield-check-line", tone: "accent" },
    { label: t("patient.summary.aiAnalyzed"), value: ai, icon: "ri-brain-line", tone: "primary" },
  ] as const;

  const toneBubble: Record<string, string> = {
    primary: "bg-primary-100 text-primary-700",
    accent: "bg-accent-100 text-accent-700",
    secondary: "bg-secondary-100 text-secondary-700",
  };

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-3 rounded-lg border border-background-200 bg-background-50 p-4">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneBubble[it.tone]}`}>
            <i className={`${it.icon} text-base`} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-foreground-400">{it.label}</p>
            <p className="font-heading text-lg font-bold leading-tight text-foreground-950">{it.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}