import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listReports } from "@/services/reports.service";
import { reportStatusMeta } from "@/lib/clinicalStatus";
import { formatDate } from "@/lib/i18nFormat";
import type { Report } from "@/types/clinical";

interface AiReportsSectionProps {
  patientId: string | null;
}

/**
 * AI analyses + reports for the patient.
 * NOTE: AI uses an honest empty state (no fabricated data) until the real
 * Ocular AI integration is available. Reports come from the real backend.
 */
export default function AiReportsSection({ patientId }: AiReportsSectionProps) {
  const { t } = useTranslation();
  const reportsState = useAsyncData<{ items: Report[]; count: number }>(
    () =>
      patientId
        ? listReports({ patientId, pageSize: 5 })
        : Promise.resolve({ items: [], count: 0 }),
    [patientId]
  );

  const reports = reportsState.data?.items ?? [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* AI Analyses — no fabricated data */}
      <Card>
        <CardHeader
          title={t("patient.ai.title")}
          subtitle={t("patient.ai.subtitle")}
          action={
            <Link
              to="/ocular-ai"
              className="whitespace-nowrap text-xs font-semibold text-accent-600 hover:text-accent-700"
            >
              {t("patient.ai.open")}
            </Link>
          }
        />
        <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
          <i className="ri-brain-line mb-2 text-2xl text-foreground-300" aria-hidden="true" />
          <p className="text-sm text-foreground-600">{t("patient.ai.empty")}</p>
          <p className="mt-1 text-xs text-foreground-400">{t("patient.ai.preparing")}</p>
        </div>
        <p className="border-t border-background-100 bg-accent-50/50 px-5 py-2.5 text-[11px] text-accent-800">
          <i className="ri-information-line mr-1" aria-hidden="true" />
          {t("patient.ai.note")}
        </p>
      </Card>

      {/* Reports — real backend */}
      <Card>
        <CardHeader
          title={t("patient.reports.title")}
          subtitle={t("patient.reports.subtitle")}
          action={
            <Link
              to="/reports"
              className="whitespace-nowrap text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              {t("patient.reports.viewAll")}
            </Link>
          }
        />
        {reportsState.loading ? (
          <div className="space-y-2 px-5 py-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-md bg-background-100" />
            ))}
          </div>
        ) : reportsState.error ? (
          <div className="flex flex-col items-center px-5 py-10 text-center">
            <p className="text-sm text-foreground-600">{reportsState.error}</p>
            <button
              type="button"
              onClick={reportsState.reload}
              className="mt-3 whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
            >
              {t("common.tryAgain")}
            </button>
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-12 text-center">
            <i className="ri-file-text-line mb-2 text-2xl text-foreground-300" aria-hidden="true" />
            <p className="text-sm text-foreground-600">{t("patient.reports.empty")}</p>
          </div>
        ) : (
          <ul className="divide-y divide-background-100">
            {reports.map((r) => {
              const meta = reportStatusMeta(r.status);
              return (
                <li key={r.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-100 text-primary-700">
                    <i className="ri-file-text-line" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground-900">
                        {r.type ?? t("patient.reports.default")}
                      </p>
                      <Badge tone={meta.tone}>{t(`reportStatus.${r.status}`, { defaultValue: meta.label })}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-foreground-500">
                      {r.exam ?? "—"}
                      {r.physician ? ` · ${r.physician}` : ""}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Link
                      to={`/reports/${r.id}`}
                      className="text-xs font-semibold text-primary-600 hover:text-primary-700"
                    >
                      {t("patient.reports.open")}
                    </Link>
                    <p className="text-[10px] text-foreground-400">{formatDate(r.created_at)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}