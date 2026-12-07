import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import EmptyState from "@/components/base/EmptyState";
import ErrorState from "@/components/base/ErrorState";
import { TableSkeleton } from "@/components/base/Skeleton";
import { useExamKpis, useExamFilterOptions, useExamList } from "@/hooks/useExams";
import { DEMO_MODE } from "@/config/demo";
import type { ExamListParams } from "@/types/examRecord";
import ExamsKpiSummary from "./components/ExamsKpiSummary";
import ExamsFilters from "./components/ExamsFilters";
import ExamsTable from "./components/ExamsTable";

const FILTER_KEYS: (keyof ExamListParams)[] = [
  "dateFrom",
  "dateTo",
  "modality",
  "eye",
  "device",
  "physician",
  "status",
  "aiStatus",
  "reportStatus",
];

type SortKey = "performedAt" | "patientName" | "status";

export default function Exams() {
  const { t } = useTranslation();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ExamListParams>({});
  const [sortBy, setSortBy] = useState<SortKey>("performedAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const params: ExamListParams = useMemo(
    () => ({ ...filters, search, sortBy, sortDir, page, pageSize }),
    [filters, search, sortBy, sortDir, page, pageSize]
  );

  const list = useExamList(params);
  const kpis = useExamKpis();
  const options = useExamFilterOptions();

  const items = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);

  const activeCount = FILTER_KEYS.reduce(
    (acc, k) => acc + (filters[k] ? 1 : 0),
    0
  );

  function patchFilters(patch: Partial<ExamListParams>) {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(0);
  }

  function clearFilters() {
    setFilters({});
    setSearchInput("");
    setSearch("");
    setPage(0);
  }

  function toggleSort(key: SortKey) {
    if (sortBy === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir(key === "performedAt" ? "desc" : "asc");
    }
    setPage(0);
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader
        crumbs={[{ label: t("exams.breadcrumb.clinical") }, { label: t("exams.breadcrumb.exams") }]}
        title={t("exams.title")}
        subtitle={t("exams.subtitle")}
      />

      <ExamsKpiSummary kpis={kpis.data} loading={kpis.loading} />

      <ExamsFilters
        params={{ ...filters, search: searchInput }}
        devices={options.data?.devices ?? []}
        physicians={options.data?.physicians ?? []}
        activeCount={activeCount}
        onChange={(patch) => {
          if ("search" in patch) {
            setSearchInput(patch.search ?? "");
          } else {
            patchFilters(patch);
          }
        }}
        onClear={clearFilters}
      />

      <Card>
        {list.loading ? (
          <TableSkeleton rows={8} columns={6} />
        ) : list.error ? (
          <ErrorState title={t("exams.error.title")} message={t("exams.error.description")} onRetry={list.reload} />
        ) : (
          <>
            <ExamsTable
              items={items}
              sortBy={sortBy}
              sortDir={sortDir}
              onSort={toggleSort}
              demo={DEMO_MODE}
            />

            {items.length === 0 && (
              <EmptyState
                icon="ri-scan-2-line"
                title={t("exams.empty.title")}
                description={t("exams.empty.description")}
                action={
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-semibold text-foreground-700 hover:bg-background-100"
                  >
                    {t("exams.filter.clear")}
                  </button>
                }
              />
            )}

            {total > 0 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-background-200 px-5 py-3 sm:flex-row">
                <span className="text-xs text-foreground-500">
                  {t("exams.pagination.summary", { from, to, total: total.toLocaleString() })}
                </span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-foreground-500">
                    {t("exams.pagination.rows")}
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPage(0);
                      }}
                      className="rounded-md border border-background-200 bg-background-50 px-2 py-1 text-xs font-medium text-foreground-700 focus:border-primary-400 focus:outline-none"
                    >
                      {[25, 50, 100].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      aria-label={t("common.previous")}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-500 hover:bg-background-100 disabled:opacity-40"
                    >
                      <i className="ri-arrow-left-s-line" aria-hidden="true" />
                    </button>
                    <span className="px-1 text-xs font-medium text-foreground-600">
                      {page + 1} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      aria-label={t("common.next")}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-500 hover:bg-background-100 disabled:opacity-40"
                    >
                      <i className="ri-arrow-right-s-line" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}