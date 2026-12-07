import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { useWorkQueue } from "@/hooks/useWorkQueue";
import { formatDateTime } from "@/lib/i18nFormat";

export default function WorkQueueSection() {
  const { data, loading, error, reload } = useWorkQueue();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const items = (data?.categories ?? []).flatMap((c) =>
    c.items.map((i) => ({ ...i, tone: c.tone, label: c.label }))
  );

  return (
    <Card>
      <CardHeader
        title={t("dashboard.workQueue.title")}
        subtitle={t("dashboard.workQueue.subtitle")}
        action={
          <Link
            to="/work-queue"
            className="whitespace-nowrap text-xs font-semibold text-primary-600 hover:text-primary-700"
          >
            {t("dashboard.workQueue.viewAll")} <i className="ri-arrow-right-line ml-1" />
          </Link>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-14">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary-300 border-t-primary-600" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
          <p className="text-sm text-foreground-600">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-3 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="text-sm text-foreground-500">{t("dashboard.workQueue.empty")}</p>
        </div>
      ) : (
        <ul className="divide-y divide-background-200">
          {items.slice(0, 6).map((item) => (
            <li
              key={`${item.category}-${item.id}`}
              onClick={() => navigate(item.to)}
              className="flex cursor-pointer items-center gap-4 px-5 py-3 transition-colors hover:bg-background-100"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-foreground-400">
                    {formatDateTime(item.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm font-medium text-foreground-900">{item.patient}</p>
                <p className="truncate text-xs text-foreground-500">
                  {item.detail} · {item.modality}
                </p>
              </div>
              <Badge tone="secondary">{t(item.label)}</Badge>
              <span className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500">
                <i className="ri-arrow-right-s-line text-lg" />
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}