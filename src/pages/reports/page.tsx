import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { useReports } from "@/hooks/useReports";
import { reportStatusMeta } from "@/lib/clinicalStatus";
import { formatDateTime } from "@/lib/i18nFormat";

const STATUS_TABS = [
  { key: "Todos", labelKey: "reports.tab.all" },
  { key: "draft", labelKey: "reports.tab.draft" },
  { key: "review", labelKey: "reports.tab.review" },
  { key: "signed", labelKey: "reports.tab.signed" },
];

const PAGE_SIZE = 20;

export default function Reports() {
  const { t } = useTranslation();
  const [status, setStatus] = useState("Todos");
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(queryInput);
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [queryInput]);

  const { data, loading, error, reload } = useReports({
    status,
    search: query,
    page,
    pageSize: PAGE_SIZE,
  });

  const reports = data?.items ?? [];
  const total = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[{ label: t("nav.section.clinical") }, { label: t("nav.reports") }]}
        title={t("reports.title")}
        subtitle={t("reports.subtitle")}
        actions={
          <Link
            to="/patients"
            className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-add-line mr-1.5" /> {t("reports.newViaRecord")}
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-sm text-foreground-400" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder={t("reports.searchPlaceholder")}
            className="w-full rounded-md border border-background-200 bg-background-50 py-2 pl-9 pr-3 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-background-200 bg-background-50 p-1">
          {STATUS_TABS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => {
                setStatus(s.key);
                setPage(0);
              }}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                status === s.key ? "bg-primary-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
              }`}
            >
              {t(s.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <Card>
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-5 animate-pulse rounded bg-background-100" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <i className="ri-error-warning-line mb-3 text-3xl text-foreground-400" />
            <p className="text-sm text-foreground-600">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
            >
              {t("common.tryAgain")}
            </button>
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <i className="ri-file-text-line mb-3 text-3xl text-foreground-300" />
            <p className="text-sm text-foreground-600">{t("reports.empty")}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-background-200 text-left text-xs font-semibold uppercase tracking-wider text-foreground-400">
                    <th className="px-5 py-3">{t("reports.table.report")}</th>
                    <th className="px-5 py-3">{t("reports.table.patient")}</th>
                    <th className="px-5 py-3">{t("reports.table.exam")}</th>
                    <th className="px-5 py-3">{t("reports.table.physician")}</th>
                    <th className="px-5 py-3">{t("reports.table.status")}</th>
                    <th className="px-5 py-3">{t("reports.table.updated")}</th>
                    <th className="px-5 py-3 text-right">{t("reports.table.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-background-100">
                  {reports.map((r) => {
                    const meta = reportStatusMeta(r.status);
                    return (
                      <tr key={r.id} className="transition-colors hover:bg-background-50">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-foreground-900">{r.type || t("reports.title")}</p>
                          <p className="font-mono text-xs text-foreground-400">{r.id}</p>
                        </td>
                        <td className="px-5 py-3.5 text-foreground-700">{r.patient || "—"}</td>
                        <td className="px-5 py-3.5 text-foreground-600">{r.exam || "—"}</td>
                        <td className="px-5 py-3.5 text-foreground-600">{r.physician || "—"}</td>
                        <td className="px-5 py-3.5">
                          <Badge tone={meta.tone} dot>{t(`reports.status.${r.status}`)}</Badge>
                        </td>
                        <td className="px-5 py-3.5 text-foreground-600">
                          {r.updated_at ? formatDateTime(r.updated_at) : r.updated || "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/reports/${r.id}`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100 hover:text-primary-600"
                              aria-label={t("reports.edit")}
                            >
                              <i className="ri-edit-line text-lg" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-background-200 px-5 py-3">
              <span className="text-xs text-foreground-500">
                {t("reports.page", { page: page + 1, total: totalPages, count: total })}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-500 hover:bg-background-100 disabled:opacity-40"
                >
                  <i className="ri-arrow-left-s-line" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-500 hover:bg-background-100 disabled:opacity-40"
                >
                  <i className="ri-arrow-right-s-line" />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}