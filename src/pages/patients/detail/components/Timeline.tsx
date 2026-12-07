import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import { timelineMeta } from "@/lib/clinicalStatus";
import { formatDateTime } from "@/lib/i18nFormat";
import type { TimelineEvent } from "@/types/clinical";

type Category = "imaging" | "reports" | "ai" | "retisync" | "other";

const CATEGORY_OF: Record<string, Category> = {
  "exam.created": "imaging",
  "image.uploaded": "imaging",
  oct: "imaging",
  retinography: "imaging",
  "report.created": "reports",
  "report.updated": "reports",
  "report.signed": "reports",
  report: "reports",
  ai: "ai",
  retisync: "retisync",
  "patient.created": "other",
  "patient.updated": "other",
  consultation: "other",
};

const CHIP_ORDER: Category[] = ["imaging", "reports", "ai", "retisync"];
const CHIP_LABEL: Record<Category, string> = {
  imaging: "patient.timeline.filter.imaging",
  reports: "patient.timeline.filter.reports",
  ai: "patient.timeline.filter.ai",
  retisync: "patient.timeline.filter.retisync",
  other: "patient.timeline.filter.other",
};

interface TimelineProps {
  events: TimelineEvent[];
  loading: boolean;
  error: string | null;
}

export default function Timeline({ events, loading, error }: TimelineProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [active, setActive] = useState<Category[]>([]);

  const categoryOf = (e: TimelineEvent): Category =>
    CATEGORY_OF[e.event_type ?? e.type ?? ""] ?? "other";

  const present = useMemo(
    () => CHIP_ORDER.filter((c) => events.some((e) => categoryOf(e) === c)),
    [events]
  );

  const filtered = useMemo(() => {
    if (active.length === 0) return events;
    return events.filter((e) => active.includes(categoryOf(e)));
  }, [events, active]);

  const years = useMemo(() => {
    const set = new Set(filtered.map((e) => new Date(e.occurred_at).getFullYear()));
    return Array.from(set).sort((a, b) => b - a);
  }, [filtered]);

  function toggle(c: Category) {
    setActive((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  }

  return (
    <Card>
      <CardHeader
        title={t("patient.timeline.title")}
        subtitle={t("patient.timeline.subtitle")}
        action={
          active.length > 0 ? (
            <button
              type="button"
              onClick={() => setActive([])}
              className="whitespace-nowrap text-xs font-medium text-foreground-500 hover:text-primary-600"
            >
              {t("patient.timeline.clearFilters")}
            </button>
          ) : undefined
        }
      />

      {present.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-background-100 px-5 py-3">
          <button
            type="button"
            onClick={() => setActive([])}
            className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              active.length === 0 ? "border-primary-500 bg-primary-50 text-primary-700" : "border-background-200 text-foreground-600 hover:bg-background-100"
            }`}
          >
            {t("patient.timeline.filter.all")}
          </button>
          {present.map((c) => {
            const on = active.includes(c);
            return (
              <button
                key={c}
                type="button"
                onClick={() => toggle(c)}
                className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-background-200 text-foreground-600 hover:bg-background-100"
                }`}
              >
                {t(CHIP_LABEL[c])}
              </button>
            );
          })}
        </div>
      )}

      <div className="px-5 py-5">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="ml-4 h-14 animate-pulse rounded-lg bg-background-100" />
            ))}
          </div>
        ) : error ? (
          <p className="py-8 text-center text-sm text-rose-600">{t("error.description")}</p>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center">
            <i className="ri-time-line mb-2 text-3xl text-foreground-300" aria-hidden="true" />
            <p className="text-sm text-foreground-500">{t("patient.timeline.empty")}</p>
          </div>
        ) : (
          years.map((year) => {
            const yearEvents = filtered.filter((e) => new Date(e.occurred_at).getFullYear() === year);
            return (
              <div key={year} className="relative">
                <div className="flex items-center gap-3 pb-3">
                  <span className="flex h-8 items-center gap-2 rounded-full bg-primary-500 px-3 text-xs font-bold text-background-50">{year}</span>
                  <span className="h-px flex-1 bg-background-200" />
                  <span className="text-[11px] font-medium text-foreground-400">
                    {t("patient.timeline.events", { count: yearEvents.length })}
                  </span>
                </div>

                <div className="ml-4 space-y-0 border-l border-background-200 pl-6 pb-2">
                  {yearEvents.map((e) => {
                    const cfg = timelineMeta(e.event_type ?? e.type);
                    const clickable = e.entity_type === "exam" && Boolean(e.entity_id);
                    return (
                      <div key={e.id} className="group relative pb-3 last:pb-0">
                        <span className={`absolute -left-[31px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-background-50 ${cfg.tone}`}>
                          <i className={`${cfg.icon} text-xs`} aria-hidden="true" />
                        </span>
                        <div
                          className={`flex flex-wrap items-start justify-between gap-2 rounded-lg border border-transparent px-2 py-1.5 transition-colors group-hover:border-background-200 group-hover:bg-background-50 ${
                            clickable ? "cursor-pointer" : ""
                          }`}
                          onClick={clickable ? () => navigate(`/exams/${e.entity_id}`) : undefined}
                          role={clickable ? "button" : undefined}
                          tabIndex={clickable ? 0 : undefined}
                          onKeyDown={
                            clickable
                              ? (ev) => {
                                  if (ev.key === "Enter") navigate(`/exams/${e.entity_id}`);
                                }
                              : undefined
                          }
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-foreground-900">{e.title}</p>
                              {e.eye && (
                                <span className="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-500">{e.eye}</span>
                              )}
                              {clickable && (
                                <span className="flex items-center gap-0.5 text-[10px] font-semibold text-primary-600">
                                  <i className="ri-external-link-line" aria-hidden="true" /> {t("patient.timeline.openExam")}
                                </span>
                              )}
                            </div>
                            {e.description && <p className="mt-0.5 text-xs text-foreground-500">{e.description}</p>}
                            <p className="mt-1 text-[11px] text-foreground-400">
                              {e.physician ? `${e.physician} · ` : ""}
                              {formatDateTime(e.occurred_at)}
                            </p>
                          </div>
                          <span className="rounded bg-background-100 px-2 py-0.5 text-[10px] font-semibold text-foreground-500">{t(CHIP_LABEL[categoryOf(e)])}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}