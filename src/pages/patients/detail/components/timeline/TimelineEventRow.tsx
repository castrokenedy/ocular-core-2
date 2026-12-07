import { useTranslation } from "react-i18next";
import SyntheticScan from "@/components/feature/SyntheticScan";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { modalityMeta } from "@/lib/imagingModalities";
import { formatTime } from "@/lib/i18nFormat";
import type { CompareRole } from "@/pages/patients/detail/components/compare/comparisonModel";
import type { ClinicalTimelineEvent, TimelineEventCategory } from "./timelineModel";

interface CategoryMeta {
  dot: string;
  badge: string;
  icon: string;
}

const CATEGORY_META: Record<TimelineEventCategory, CategoryMeta> = {
  exam: { dot: "bg-primary-500", badge: "bg-primary-100 text-primary-800", icon: "ri-scan-2-line" },
  imaging: { dot: "bg-secondary-500", badge: "bg-secondary-100 text-secondary-800", icon: "ri-image-2-line" },
  report: { dot: "bg-accent-500", badge: "bg-accent-100 text-accent-800", icon: "ri-file-text-line" },
  secondOpinion: { dot: "bg-primary-700", badge: "bg-primary-100 text-primary-800", icon: "ri-user-shared-line" },
};

interface Props {
  event: ClinicalTimelineEvent;
  isLast: boolean;
  onOpenStudy: (examId: string) => void;
  onOpenReport: (reportId: string) => void;
  onOpenRequest: (requestId: string) => void;
  /** Entra no modo de comparação com este estudo como baseline. */
  onCompareSelect: (event: ClinicalTimelineEvent) => void;
  /** Modo de seleção longitudinal ativo. */
  compareMode: boolean;
  /** Papel deste estudo no par de comparação (quando selecionado). */
  compareRole: CompareRole | null;
}

function Thumb({ event }: { event: ClinicalTimelineEvent }) {
  if (event.category === "report") {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-background-200 bg-background-100">
        <i className="ri-file-text-line text-lg text-accent-600" aria-hidden="true" />
      </div>
    );
  }
  if (event.category === "secondOpinion") {
    const icon =
      event.phase === "opinionIssued"
        ? "ri-file-shield-2-line"
        : event.phase === "inReview"
          ? "ri-search-eye-line"
          : "ri-file-add-line";
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-background-200 bg-primary-50">
        <i className={`${icon} text-lg text-primary-700`} aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-background-200 bg-background-100">
      {event.thumbnailUrl ? (
        <img
          src={event.thumbnailUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <SyntheticScan kind={event.scanKind} seed={event.scanSeed} />
      )}
    </div>
  );
}

/**
 * Linha de evento compacta: thumbnail pequena, título, badges de modalidade e
 * lateralidade, e a indicação longitudinal ("N estudos relacionados" + Comparar).
 * Uma linha vertical discreta conecta os eventos de cada dia.
 *
 * No modo de comparação, a linha vira um alvo de seleção longitudinal e exibe o
 * papel atribuído (BASELINE / FOLLOW-UP) por rótulo — nunca só por cor.
 */
export default function TimelineEventRow({
  event,
  isLast,
  onOpenStudy,
  onOpenReport,
  onOpenRequest,
  onCompareSelect,
  compareMode,
  compareRole,
}: Props) {
  const { t } = useTranslation();
  const meta = CATEGORY_META[event.category];
  const title = event.titleKey
    ? t(event.titleKey)
    : event.rawType
      ? examTypeLabel(event.rawType)
      : t("common.na");
  const modality = event.modality ? modalityMeta(event.modality) : null;
  const hasTime = Boolean(event.date && event.date.includes("T"));
  const isNavigable = Boolean(event.examId || event.reportId || event.requestId);
  const comparable = Boolean(event.examId) && event.category !== "report" && event.category !== "secondOpinion";
  const showRelated = event.relatedCount >= 2 && Boolean(event.examId);

  const activate = () => {
    if (compareMode) {
      if (comparable) onCompareSelect(event);
      return;
    }
    if (event.examId) onOpenStudy(event.examId);
    else if (event.reportId) onOpenReport(event.reportId);
    else if (event.requestId) onOpenRequest(event.requestId);
  };

  const rolePill =
    compareRole === "baseline"
      ? { className: "bg-accent-500 text-background-50", label: `${t("patient.compare.baselineShort")} 1` }
      : compareRole === "followUp"
        ? { className: "bg-secondary-500 text-background-50", label: `${t("patient.compare.followUpShort")} 2` }
        : null;

  return (
    <div className="relative flex gap-3">
      {/* Rail vertical discreto */}
      <div className="relative flex w-4 shrink-0 justify-center">
        {!isLast && <span className="absolute bottom-0 top-4 w-px bg-background-200" aria-hidden="true" />}
        <span className={`relative z-10 mt-3.5 h-2.5 w-2.5 rounded-full ring-4 ring-background-50 ${meta.dot}`} aria-hidden="true" />
      </div>

      <div className="mb-3 min-w-0 flex-1">
        <div
          role={isNavigable || compareMode ? "button" : undefined}
          tabIndex={isNavigable || compareMode ? 0 : undefined}
          onClick={activate}
          onKeyDown={
            isNavigable || compareMode
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    activate();
                  }
                }
              : undefined
          }
          className={`group flex items-center gap-3 rounded-lg border bg-background-50 p-2.5 transition-colors ${
            compareRole === "baseline"
              ? "border-accent-400 ring-1 ring-accent-200"
              : compareRole === "followUp"
                ? "border-secondary-400 ring-1 ring-secondary-200"
                : "border-background-200"
          } ${
            compareMode
              ? comparable
                ? "cursor-pointer hover:border-accent-300 hover:bg-background-100"
                : "cursor-default opacity-70"
              : isNavigable
                ? "cursor-pointer hover:border-primary-300 hover:bg-background-100"
                : ""
          }`}
        >
          <Thumb event={event} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-foreground-900">{title}</span>
              {rolePill ? (
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${rolePill.className}`}>
                  {rolePill.label}
                </span>
              ) : (
                <>
                  {modality && event.category !== "report" && (
                    <span className="shrink-0 rounded bg-secondary-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-secondary-800">
                      {modality.short}
                    </span>
                  )}
                  {event.laterality && (
                    <span className="shrink-0 rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-500">
                      {t(`eye.${event.laterality}`)}
                    </span>
                  )}
                </>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-2 truncate text-[11px] text-foreground-500">
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${meta.badge}`}>
                {t(`patient.clinicalTimeline.filter.${event.category}`)}
              </span>
              {event.detail && <span className="truncate">{event.detail}</span>}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {hasTime && <span className="hidden text-[11px] text-foreground-400 sm:inline">{formatTime(event.date)}</span>}
            {!compareMode && comparable && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCompareSelect(event);
                }}
                title={t("patient.compare.start")}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-background-200 text-foreground-500 transition-colors hover:bg-background-100 hover:text-accent-600"
              >
                <i className="ri-layout-column-line" aria-hidden="true" />
              </button>
            )}
            {!compareMode && isNavigable && (
              <i className="ri-arrow-right-s-line text-lg text-foreground-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-500" aria-hidden="true" />
            )}
          </div>
        </div>

        {showRelated && !compareMode && (
          <div className="mt-1.5 flex flex-wrap items-center gap-2 pl-1">
            <span className="flex items-center gap-1 text-[11px] font-medium text-foreground-500">
              <i className="ri-links-line text-primary-600" aria-hidden="true" />
              {t("patient.clinicalTimeline.related", { count: event.relatedCount })}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCompareSelect(event);
              }}
              className="flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-background-200 px-2 py-0.5 text-[11px] font-medium text-foreground-700 hover:bg-background-100"
            >
              <i className="ri-layout-column-line" aria-hidden="true" />
              {t("patient.clinicalTimeline.compare")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}