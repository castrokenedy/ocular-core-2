import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { useWorkQueue } from "@/hooks/useWorkQueue";
import { formatDate } from "@/lib/i18nFormat";
import type { WorkQueueCategoryKey, WorkQueueItem } from "@/services/workQueue.service";

const PRIORITY_TONE: Record<string, "danger" | "warning" | "neutral"> = {
  high: "danger",
  medium: "warning",
  low: "neutral",
};

export default function WorkQueue() {
  const { t } = useTranslation();
  const { data, loading, error, reload } = useWorkQueue();
  const [filter, setFilter] = useState<WorkQueueCategoryKey | "all">("all");

  const categories = data?.categories ?? [];
  const counters = data?.counters;

  const allItems = useMemo(
    () =>
      categories
        .flatMap((c) => c.items)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [categories]
  );

  const visibleItems = useMemo<WorkQueueItem[]>(
    () => (filter === "all" ? allItems : allItems.filter((i) => i.category === filter)),
    [allItems, filter]
  );

  const total = data?.total ?? 0;

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[{ label: t("nav.section.clinical") }, { label: t("nav.workQueue") }]}
        title={t("workQueue.title")}
        subtitle={t("workQueue.subtitle")}
        actions={
          <button
            type="button"
            onClick={reload}
            className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-refresh-line mr-1.5" /> {t("workQueue.refresh")}
          </button>
        }
      />

      {/* Category counters */}
      {counters && (
        <div className="mb-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
              filter === "all"
                ? "border-primary-300 bg-primary-50"
                : "border-background-200 bg-background-50 hover:bg-background-100"
            }`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground-100 text-foreground-600">
              <i className="ri-stack-line text-base" />
            </span>
            <span>
              <span className="block text-xl font-bold leading-none text-foreground-950">{total}</span>
              <span className="mt-1 block text-xs font-medium text-foreground-600">{t("workQueue.filter.all")}</span>
            </span>
          </button>

          {categories.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setFilter(c.key)}
              className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                filter === c.key
                  ? "border-primary-300 bg-primary-50"
                  : "border-background-200 bg-background-50 hover:bg-background-100"
              }`}
            >
              <span className={`flex h-8 w-8 items-center justify-center rounded-md ${c.tone}`}>
                <i className={`${c.icon} text-base`} />
              </span>
              <span>
                <span className="block text-xl font-bold leading-none text-foreground-950">
                  {counters[c.key]}
                </span>
                <span className="mt-1 block max-w-[180px] truncate text-xs font-medium text-foreground-600">
                  {t(c.label)}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <Card>
          <div className="space-y-3 p-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-6 animate-pulse rounded bg-background-100" />
            ))}
          </div>
        </Card>
      ) : error ? (
        <Card className="flex flex-col items-center justify-center px-5 py-20 text-center">
          <i className="ri-error-warning-line mb-3 text-3xl text-foreground-400" />
          <p className="text-sm text-foreground-600">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            {t("common.tryAgain")}
          </button>
        </Card>
      ) : visibleItems.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-5 py-20 text-center">
          <i className="ri-check-double-line mb-3 text-3xl text-foreground-400" />
          <p className="text-sm text-foreground-500">{t("workQueue.empty")}</p>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-sm">
              <thead>
                <tr className="border-b border-background-200 text-left text-xs font-semibold uppercase tracking-wider text-foreground-400">
                  <th className="px-5 py-3">{t("workQueue.table.patient")}</th>
                  <th className="px-5 py-3">{t("workQueue.table.exam")}</th>
                  <th className="px-5 py-3">{t("workQueue.table.modality")}</th>
                  <th className="px-5 py-3">{t("workQueue.table.acquired")}</th>
                  <th className="px-5 py-3">{t("workQueue.table.status")}</th>
                  <th className="px-5 py-3">{t("workQueue.table.assigned")}</th>
                  <th className="px-5 py-3">{t("workQueue.table.priority")}</th>
                  <th className="px-5 py-3 text-right">{t("workQueue.table.action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-background-100">
                {visibleItems.map((item) => (
                  <tr key={`${item.category}-${item.id}`} className="transition-colors hover:bg-background-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-foreground-900">{item.patient}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-foreground-700">{item.detail}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone="secondary">{item.modality}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-foreground-600">
                      {formatDate(item.acquiredAt ?? item.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      {item.statusKey ? (
                        <span className="text-foreground-600">{t(item.statusKey)}</span>
                      ) : (
                        <span className="text-foreground-600">{t(item.action)}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-foreground-600">
                      {item.assignedTo ?? t("workQueue.unassigned")}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={PRIORITY_TONE[item.priority ?? "low"]}>
                        {t(`workQueue.priority.${item.priority ?? "low"}`)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={item.to}
                        className="whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
                      >
                        {t(item.action)}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-background-200 px-5 py-3">
            <span className="text-xs text-foreground-500">
              {t("workQueue.showing", { shown: visibleItems.length, total })}
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}