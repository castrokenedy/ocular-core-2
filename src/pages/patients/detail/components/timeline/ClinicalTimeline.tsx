import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/i18nFormat";
import EmptyState from "@/components/base/EmptyState";
import ErrorState from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import type { Exam, ExamImage, Report } from "@/types/clinical";
import {
  buildClinicalTimeline,
  groupTimelineByDay,
  type ClinicalTimelineEvent,
  type TimelineEventCategory,
} from "./timelineModel";
import TimelineEventRow from "./TimelineEventRow";
import CompareModeBanner from "@/pages/patients/detail/components/compare/CompareModeBanner";
import CompareTray from "@/pages/patients/detail/components/compare/CompareTray";
import { entryFromTimelineEvent } from "@/pages/patients/detail/components/compare/comparisonModel";
import type { LongitudinalComparison } from "@/pages/patients/detail/components/compare/useLongitudinalComparison";

interface Props {
  patientId: string;
  exams: Exam[];
  images: ExamImage[];
  reports: Report[];
  loading: boolean;
  error: string | null;
  onReload: () => void;
  /** Abre o Clinical Media Browser posicionado no study do exame. */
  onOpenStudy: (examId: string) => void;
  /** Store COMPARTILHADA do fluxo de comparação longitudinal. */
  comparison: LongitudinalComparison;
}

type CategoryFilter = "all" | TimelineEventCategory;

const CATEGORY_CHIPS: CategoryFilter[] = ["all", "exam", "imaging", "report", "secondOpinion"];
const EYE_CHIPS = ["OD", "OS", "OU"] as const;
type EyeFilter = (typeof EYE_CHIPS)[number];

/**
 * ClinicalTimeline — visão longitudinal unificada do paciente.
 *
 * Complementa (não substitui) o Clinical Media Browser: mostra cronologicamente
 * exames, imagens, laudos e segundas opiniões agrupados por dia, com thumbnails
 * pequenas, badges de modalidade e indicação de estudos relacionados entre datas.
 */
export default function ClinicalTimeline({
  patientId,
  exams,
  images,
  reports,
  loading,
  error,
  onReload,
  onOpenStudy,
  comparison,
}: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [category, setCategory] = useState<CategoryFilter>("all");
  const [eye, setEye] = useState<EyeFilter | null>(null);

  const allEvents = useMemo(
    () => buildClinicalTimeline(exams, images, reports, patientId).events,
    [exams, images, reports, patientId]
  );

  const filtered = useMemo(
    () =>
      allEvents.filter((event) => {
        if (category !== "all" && event.category !== category) return false;
        if (eye && event.laterality !== eye) return false;
        return true;
      }),
    [allEvents, category, eye]
  );

  const groups = useMemo(() => groupTimelineByDay(filtered), [filtered]);
  const filterActive = category !== "all" || eye !== null;

  const clearFilters = () => {
    setCategory("all");
    setEye(null);
  };

  const openReport = (reportId: string) => navigate(`/reports/${reportId}`);
  const openRequest = (requestId: string) => navigate(`/second-opinion/${requestId}`);

  // Mesma store/lógica do Clinical Media Browser.
  const compareSelect = (event: ClinicalTimelineEvent) => {
    const entry = entryFromTimelineEvent(event);
    if (!entry) return;
    if (!comparison.active) comparison.enter([entry]);
    else comparison.toggle(entry);
  };

  function launchComparison() {
    if (!comparison.baseline || !comparison.followUp) return;
    const params = new URLSearchParams();
    params.set("patientId", patientId);
    params.set("baselineExam", comparison.baseline.examId);
    params.set("followupExam", comparison.followUp.examId);
    if (comparison.baseline.modalityCode) params.set("modality", comparison.baseline.modalityCode);
    if (comparison.baseline.laterality) params.set("eye", comparison.baseline.laterality);
    params.set("source", "ocular");
    navigate(`/retisync?${params.toString()}`);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[1100px] space-y-5">
        <Skeleton className="h-24 w-full rounded-lg" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <div className="w-4 shrink-0" />
            <div className="flex h-[68px] flex-1 items-center gap-3 rounded-lg border border-background-200 bg-background-50 p-2.5">
              <Skeleton className="h-12 w-12 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-2/5" />
                <Skeleton className="h-2.5 w-1/4" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[1100px] rounded-lg border border-background-200 bg-background-50">
        <ErrorState message={t("error.description")} onRetry={onReload} />
      </div>
    );
  }

  const everything = allEvents.length === 0;

  return (
    <div className="mx-auto max-w-[1100px]">
      {comparison.active && (
        <>
          <CompareModeBanner count={comparison.selected.length} onExit={comparison.exit} />
          <CompareTray
            baseline={comparison.baseline}
            followUp={comparison.followUp}
            incompatible={comparison.incompatible}
            intervalDays={comparison.intervalDays}
            onClearSlot={comparison.clearSlot}
            onLaunch={launchComparison}
            canLaunch={comparison.ready}
          />
        </>
      )}

      {/* Toolbar */}
      <div className="mb-5 rounded-lg border border-background-200 bg-background-50 p-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-100 text-primary-700">
            <i className="ri-time-line text-base" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-base font-bold text-foreground-950">
              {t("patient.clinicalTimeline.title")}
            </h2>
            <p className="text-xs text-foreground-500">{t("patient.clinicalTimeline.subtitle")}</p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-background-200 p-1">
            {CATEGORY_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setCategory(chip)}
                aria-pressed={category === chip}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  category === chip
                    ? "bg-primary-500 text-background-50"
                    : "text-foreground-600 hover:bg-background-100"
                }`}
              >
                {t(`patient.clinicalTimeline.filter.${chip}`)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-full border border-background-200 p-1">
            <span className="px-2 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
              {t("patient.clinicalTimeline.laterality")}
            </span>
            {EYE_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setEye((prev) => (prev === chip ? null : chip))}
                aria-pressed={eye === chip}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  eye === chip ? "bg-secondary-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
                }`}
              >
                {t(`eye.${chip}`)}
              </button>
            ))}
          </div>

          <span className="ml-auto text-xs text-foreground-500">
            {t("patient.clinicalTimeline.events", { count: filtered.length })}
          </span>

          {filterActive && (
            <button
              type="button"
              onClick={clearFilters}
              className="whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-foreground-500 hover:text-foreground-900"
            >
              <i className="ri-filter-off-line mr-1" aria-hidden="true" />
              {t("common.clearFilters")}
            </button>
          )}
        </div>
      </div>

      {everything ? (
        <div className="rounded-lg border border-background-200 bg-background-50">
          <EmptyState icon="ri-time-line" title={t("patient.clinicalTimeline.empty")} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-background-200 bg-background-50">
          <EmptyState
            icon="ri-filter-off-line"
            title={t("patient.clinicalTimeline.emptyFiltered")}
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 transition-colors hover:bg-background-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              >
                <i className="ri-filter-off-line mr-1.5" aria-hidden="true" />
                {t("common.clearFilters")}
              </button>
            }
          />
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.date} id={`timeline-day-${group.date}`} className="scroll-mt-6">
              <div className="mb-2.5 flex items-center gap-3">
                <h3 className="whitespace-nowrap text-sm font-bold uppercase tracking-wide text-foreground-800">
                  {group.date === "unknown"
                    ? t("patient.clinicalTimeline.dateUnknown")
                    : formatDate(`${group.date}T00:00:00.000Z`)}
                </h3>
                <span className="whitespace-nowrap rounded-full bg-background-100 px-2 py-0.5 text-[11px] font-medium text-foreground-500">
                  {t("patient.clinicalTimeline.events", { count: group.events.length })}
                </span>
                <span className="h-px flex-1 bg-background-200" />
              </div>

              <div>
                {group.events.map((event: ClinicalTimelineEvent, index) => (
                  <TimelineEventRow
                    key={event.id}
                    event={event}
                    isLast={index === group.events.length - 1}
                    onOpenStudy={onOpenStudy}
                    onOpenReport={openReport}
                    onOpenRequest={openRequest}
                    onCompareSelect={compareSelect}
                    compareMode={comparison.active}
                    compareRole={comparison.active ? comparison.roleOf(event.examId ?? "") : null}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}