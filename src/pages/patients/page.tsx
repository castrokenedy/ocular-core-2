import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import EmptyState from "@/components/base/EmptyState";
import ErrorState from "@/components/base/ErrorState";
import { TableSkeleton } from "@/components/base/Skeleton";
import { usePatients } from "@/hooks/usePatients";
import { ageFromDob } from "@/lib/clinicalIds";
import { formatDate } from "@/lib/i18nFormat";
import type { Patient } from "@/types/clinical";
import NewPatientModal from "./components/NewPatientModal";

type StatusFilter = "Todas" | "Ativo" | "Retorno" | "Novo";

const statusTone: Record<string, "success" | "accent" | "secondary"> = {
  Ativo: "success",
  Retorno: "accent",
  Novo: "secondary",
};

const statusLabelKey: Record<string, string> = {
  Ativo: "status.active",
  Retorno: "status.return",
  Novo: "status.new",
};

const filterOptions: { value: StatusFilter; labelKey: string }[] = [
  { value: "Todas", labelKey: "patients.filter.all" },
  { value: "Ativo", labelKey: "patients.filter.active" },
  { value: "Retorno", labelKey: "patients.filter.return" },
  { value: "Novo", labelKey: "patients.filter.new" },
];

const PAGE_SIZE = 20;

export default function Patients() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("Todas");
  const [page, setPage] = useState(0);
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // debounce search (server-side)
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(queryInput);
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [queryInput]);

  const { data, loading, error, reload } = usePatients({
    search: query,
    status: statusFilter,
    page,
    pageSize: PAGE_SIZE,
  });

  const patients = data?.items ?? [];
  const total = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const subtitle = useMemo(() => t("patients.subtitle", { count: total }), [t, total]);

  function onCreated(p: Patient) {
    setToast(t("patients.created", { name: p.name }));
    setTimeout(() => setToast(null), 3000);
    reload();
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[{ label: t("patients.breadcrumb.clinical") }, { label: t("patients.breadcrumb.patients") }]}
        title={t("patients.title")}
        subtitle={subtitle}
        actions={
          <button
            type="button"
            onClick={() => setShowNewPatient(true)}
            className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            <i className="ri-user-add-line mr-1.5" /> {t("patients.newPatient")}
          </button>
        }
      />

      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <i className="ri-checkbox-circle-line text-lg" />
          {toast}
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-auto text-emerald-600 hover:text-emerald-800"
            aria-label={t("common.close")}
          >
            <i className="ri-close-line" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-sm text-foreground-400" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder={t("patients.searchPlaceholder")}
            className="w-full rounded-md border border-background-200 bg-background-50 py-2 pl-9 pr-3 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-background-200 bg-background-50 p-1">
          {filterOptions.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => {
                setStatusFilter(s.value);
                setPage(0);
              }}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === s.value
                  ? "bg-primary-500 text-background-50"
                  : "text-foreground-600 hover:bg-background-100"
              }`}
            >
              {t(s.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <Card>
        {loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : error ? (
          <ErrorState onRetry={reload} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-background-200 text-left text-xs font-semibold uppercase tracking-wider text-foreground-400">
                    <th className="px-5 py-3">{t("patients.table.patient")}</th>
                    <th className="px-5 py-3">{t("patients.table.record")}</th>
                    <th className="px-5 py-3">{t("patients.table.dob")}</th>
                    <th className="px-5 py-3">{t("patients.table.lastExam")}</th>
                    <th className="px-5 py-3">{t("patients.table.exams")}</th>
                    <th className="px-5 py-3">{t("patients.table.status")}</th>
                    <th className="px-5 py-3 text-right">{t("patients.table.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-background-100">
                  {patients.map((p) => (
                    <tr key={p.id} className="group transition-colors hover:bg-background-50">
                      <td className="px-5 py-3.5">
                        <Link to={`/patients/${p.id}`} className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                            {p.name
                              .split(" ")
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join("")}
                          </span>
                          <span className="font-medium text-foreground-900 group-hover:text-primary-700">
                            {p.name}
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-foreground-500">
                        {p.medical_record_number || p.id}
                      </td>
                      <td className="px-5 py-3.5 text-foreground-600">
                        {p.dob ? `${formatDate(p.dob)} · ${t("patients.age", { age: ageFromDob(p.dob) ?? "—" })}` : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-foreground-600">{p.last_exam || "—"}</td>
                      <td className="px-5 py-3.5 text-foreground-600">{p.exam_count ?? 0}</td>
                      <td className="px-5 py-3.5">
                        <Badge tone={statusTone[p.status] ?? "secondary"} dot>
                          {p.status ? t(statusLabelKey[p.status] ?? "common.unknown") : "—"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/patients/${p.id}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100 hover:text-primary-600"
                            aria-label={t("common.open")}
                          >
                            <i className="ri-arrow-right-s-line text-lg" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {patients.length === 0 && (
              <EmptyState
                icon="ri-user-search-line"
                title={query || statusFilter !== "Todas" ? t("patients.empty.search") : t("patients.empty.none")}
                action={
                  !query && statusFilter === "Todas" ? (
                    <button
                      type="button"
                      onClick={() => setShowNewPatient(true)}
                      className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
                    >
                      <i className="ri-user-add-line mr-1.5" /> {t("patients.empty.cta")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setQueryInput("");
                        setStatusFilter("Todas");
                      }}
                      className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-semibold text-foreground-700 hover:bg-background-100"
                    >
                      {t("common.clearFilters")}
                    </button>
                  )
                }
              />
            )}

            {patients.length > 0 && (
              <div className="flex items-center justify-between border-t border-background-200 px-5 py-3">
                <span className="text-xs text-foreground-500">
                  {t("common.page", { page: page + 1, total: totalPages })} · {t("common.records", { count: total })}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    aria-label={t("common.previous")}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-500 hover:bg-background-100 disabled:opacity-40"
                  >
                    <i className="ri-arrow-left-s-line" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    aria-label={t("common.next")}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-500 hover:bg-background-100 disabled:opacity-40"
                  >
                    <i className="ri-arrow-right-s-line" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      <NewPatientModal
        open={showNewPatient}
        onClose={() => setShowNewPatient(false)}
        onCreated={onCreated}
        onOpenPatient={(id) => navigate(`/patients/${id}`)}
      />
    </div>
  );
}