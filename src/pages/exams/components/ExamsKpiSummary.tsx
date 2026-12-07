import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/base/Skeleton";
import type { ExamKpis } from "@/types/examRecord";

interface KpiDef {
  key: keyof ExamKpis;
  labelKey: string;
  icon: string;
  tone: "primary" | "accent" | "secondary" | "warning";
}

const KPIS: KpiDef[] = [
  { key: "total", labelKey: "exams.kpi.total", icon: "ri-archive-2-line", tone: "primary" },
  { key: "today", labelKey: "exams.kpi.today", icon: "ri-calendar-check-line", tone: "secondary" },
  { key: "pendingReports", labelKey: "exams.kpi.pendingReports", icon: "ri-file-text-line", tone: "warning" },
  { key: "aiAnalyzed", labelKey: "exams.kpi.aiAnalyzed", icon: "ri-brain-line", tone: "accent" },
  { key: "processing", labelKey: "exams.kpi.processing", icon: "ri-loader-4-line", tone: "secondary" },
];

const toneBubble = {
  primary: "bg-primary-100 text-primary-700",
  accent: "bg-accent-100 text-accent-700",
  secondary: "bg-secondary-100 text-secondary-700",
  warning: "bg-amber-100 text-amber-700",
};

export default function ExamsKpiSummary({ kpis, loading }: { kpis: ExamKpis | null; loading: boolean }) {
  const { t } = useTranslation();

  if (loading || !kpis) {
    return (
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-background-200 bg-background-50 p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-3 h-6 w-12" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
      {KPIS.map((k) => (
        <div key={k.key} className="flex items-center gap-3 rounded-lg border border-background-200 bg-background-50 p-4">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneBubble[k.tone]}`}>
            <i className={`${k.icon} text-base`} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-foreground-400">{t(k.labelKey)}</p>
            <p className="font-heading text-xl font-bold leading-tight text-foreground-950">
              {kpis[k.key].toLocaleString()}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}