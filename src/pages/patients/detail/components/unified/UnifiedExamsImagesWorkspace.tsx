import { useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { DEMO_MODE } from "@/config/demo";
import EmptyState from "@/components/base/EmptyState";
import ErrorState from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import { modalityMeta } from "@/lib/imagingModalities";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import { useClinicalSelection } from "@/hooks/useClinicalSelection";
import { useClinicalDrag } from "@/hooks/useClinicalDrag";
import type { Exam, ExamImage, Report } from "@/types/clinical";
import type { ClinicalModality } from "@/types/imaging";
import type { ClinicalSelectionItem } from "@/types/clinicalSelection";
import { buildUnifiedExams, examSelectionItem, type UnifiedExamVm } from "./examWorkspaceModel";
import { buildHistoryMatrix, buildMediaObjects, groupMediaByDate } from "./clinicalMediaModel";
import type { ClinicalMediaObject } from "./clinicalMediaModel";
import ClinicalObjectLauncher from "./ClinicalObjectLauncher";
import ExamClinicalCard from "./ExamClinicalCard";
import ClinicalMediaGallery from "./ClinicalMediaGallery";
import ImagingHistoryMatrix from "./ImagingHistoryMatrix";
import ClinicalDateRail, { type DateRailGroup } from "./ClinicalDateRail";
import ClinicalFiltersPopover, {
  EMPTY_FILTERS,
  isFilterActive,
  MAIN_MODALITIES,
  OTHER_MODALITY,
  type ClinicalFilterState,
} from "./ClinicalFiltersPopover";
import ClinicalSelectionTray from "./ClinicalSelectionTray";
import ClinicalDragPreview from "./ClinicalDragPreview";
import CompareModeBanner from "@/pages/patients/detail/components/compare/CompareModeBanner";
import CompareTray from "@/pages/patients/detail/components/compare/CompareTray";
import { entryFromExamVm } from "@/pages/patients/detail/components/compare/comparisonModel";
import type { LongitudinalComparison } from "@/pages/patients/detail/components/compare/useLongitudinalComparison";

interface Props {
  patientId: string;
  /** Nome do paciente — preserva contexto ao abrir um objeto clínico. */
  patientName?: string;
  exams: Exam[];
  images: ExamImage[];
  reports: Report[];
  loading: boolean;
  error: string | null;
  onReload: () => void;
  /** Seleção restaurada ao voltar do fluxo de Segunda Opinião. */
  initialSelection?: ClinicalSelectionItem[];
  /** Study a posicionar/destacar (ex.: vindo da Linha do Tempo). */
  focusExamId?: string | null;
  /** Store COMPARTILHADA do fluxo de comparação longitudinal. */
  comparison: LongitudinalComparison;
}

const DAY = 86_400_000;
const MAIN_MODALITY_SET = new Set<string>(MAIN_MODALITIES);
type ViewMode = "grid" | "list";
type SortKey = "desc" | "asc" | "modality" | "device";

const VIEW_ICONS: Record<ViewMode, string> = {
  grid: "ri-grid-fill",
  list: "ri-menu-line",
};

const VIEW_LABELS: Record<ViewMode, string> = {
  grid: "patient.unified.view.clinicalGrid",
  list: "patient.unified.view.compactList",
};

const GRID_COLS = "grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";

export default function UnifiedExamsImagesWorkspace({
  patientId,
  patientName,
  exams,
  images,
  reports,
  loading,
  error,
  onReload,
  initialSelection,
  focusExamId,
  comparison,
}: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const selection = useClinicalSelection(initialSelection);

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ClinicalFilterState>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>("desc");
  const [view, setView] = useState<ViewMode>("grid");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [expandedStudies, setExpandedStudies] = useState<Record<string, boolean>>({});
  const [collapsedStudies, setCollapsedStudies] = useState<Record<string, boolean>>({});
  const [focusedStudyId, setFocusedStudyId] = useState<string | null>(null);
  const [launcher, setLauncher] = useState<{
    vm: UnifiedExamVm;
    objects: ClinicalMediaObject[];
    index: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const vms = useMemo(() => buildUnifiedExams(exams, images, reports), [exams, images, reports]);

  /** Normaliza a seleção para o payload de exames (drag / Segunda Opinião). */
  const toExamPayload = useMemo(
    () =>
      (items: ClinicalSelectionItem[]): ClinicalSelectionItem[] => {
        const byExam = new Map<string, ClinicalSelectionItem>();
        items.forEach((it) => {
          const examId = it.examId ?? null;
          if (!examId) return;
          if (it.type === "exam") {
            byExam.set(examId, it);
          } else if (!byExam.has(examId)) {
            const vm = vms.find((v) => v.id === examId);
            byExam.set(examId, vm ? examSelectionItem(vm) : { ...it, id: `exam:${examId}`, type: "exam" });
          }
        });
        return Array.from(byExam.values());
      },
    [vms]
  );

  const examPayload = useMemo(() => toExamPayload(selection.items), [toExamPayload, selection.items]);
  const payloadModalities = useMemo(() => new Set(examPayload.map((i) => i.modality).filter(Boolean)), [examPayload]);
  const canCompare = examPayload.length >= 2 && payloadModalities.size === 1;

  /** Pares candidatos a partir da seleção clínica atual (para semear o modo). */
  const seedCompareEntries = useMemo(
    () =>
      examPayload
        .map((it) => vms.find((v) => v.id === it.examId))
        .filter((v): v is UnifiedExamVm => Boolean(v))
        .map((vm) => entryFromExamVm(vm)),
    [examPayload, vms]
  );

  /** Lança a comparação no fluxo RetiSync existente (deep-link demonstrativo). */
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

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3200);
  };

  /** Ponto ÚNICO do fluxo de Segunda Opinião — usado pelo clique E pelo drag. */
  function launchSecondOpinion(payload: ClinicalSelectionItem[]) {
    if (!payload.length) return;
    navigate(`/second-opinion/request/${patientId}`, { state: { preselected: payload } });
  }

  const drag = useClinicalDrag({
    onDropOnSecondOpinion: (items) => {
      launchSecondOpinion(items);
      showToast(t("patient.unified.drag.added", { count: items.length }));
    },
  });

  function handleStartDrag(e: ReactPointerEvent, vm: UnifiedExamVm) {
    const id = `exam:${vm.id}`;
    const already = selection.has(id);
    const item = examSelectionItem(vm);
    const baseItems = already ? selection.items : [...selection.items, item];
    if (!already) selection.add(item);
    drag.startDrag(e, toExamPayload(baseItems), vm.id);
  }

  const modalityOptions = useMemo(
    () => Array.from(new Set(vms.map((v) => v.clinicalModality).filter(Boolean) as ClinicalModality[])),
    [vms]
  );
  const deviceOptions = useMemo(
    () => Array.from(new Set(vms.map((v) => v.device).filter(Boolean) as string[])).sort(),
    [vms]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const now = Date.now();
    const todayIso = new Date().toISOString().slice(0, 10);
    const rangeStart = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00.000Z`).getTime() : null;
    const rangeEnd = filters.dateTo ? new Date(`${filters.dateTo}T23:59:59.999Z`).getTime() : null;

    const rows = vms.filter((v) => {
      if (term) {
        const hay = [
          v.type,
          examTypeLabel(v.type),
          v.modalityCode ?? "",
          v.clinicalModality ? modalityMeta(v.clinicalModality).label : "",
          v.device ?? "",
          v.eye ?? "",
          v.performedAt ? formatDate(v.performedAt) : "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(term)) return false;
      }

      if (filters.modality) {
        if (filters.modality === OTHER_MODALITY) {
          if (v.clinicalModality && MAIN_MODALITY_SET.has(v.clinicalModality)) return false;
        } else if (v.clinicalModality !== filters.modality) {
          return false;
        }
      }

      if (filters.eye && v.eye !== filters.eye) return false;
      if (filters.device && v.device !== filters.device) return false;

      if (filters.hasReport) {
        const has = v.reportStatus !== "pending";
        if (filters.hasReport === "yes" && !has) return false;
        if (filters.hasReport === "no" && has) return false;
      }

      if (filters.reportStatus) {
        if (filters.reportStatus === "signed" && v.reportStatus !== "signed") return false;
        if (filters.reportStatus === "draft" && v.reportStatus !== "draft" && v.reportStatus !== "review") return false;
        if (filters.reportStatus === "none" && v.reportStatus !== "pending") return false;
      }

      if (filters.date && (v.performedAt?.slice(0, 10) ?? "") !== filters.date) return false;

      if (filters.period) {
        if (filters.period === "today") {
          if (!v.performedAt || v.performedAt.slice(0, 10) !== todayIso) return false;
        } else if (filters.period === "custom") {
          const ts = v.performedAt ? new Date(v.performedAt).getTime() : 0;
          if (rangeStart !== null && ts < rangeStart) return false;
          if (rangeEnd !== null && ts > rangeEnd) return false;
        } else {
          const days = Number(filters.period);
          const ts = v.performedAt ? new Date(v.performedAt).getTime() : 0;
          if (Number.isFinite(days) && ts < now - days * DAY) return false;
        }
      }

      return true;
    });

    return rows.sort((a, b) => {
      if (sort === "modality") return (a.clinicalModality ?? "").localeCompare(b.clinicalModality ?? "");
      if (sort === "device") return (a.device ?? "").localeCompare(b.device ?? "");
      const ta = a.performedAt ? new Date(a.performedAt).getTime() : 0;
      const tb = b.performedAt ? new Date(b.performedAt).getTime() : 0;
      return sort === "desc" ? tb - ta : ta - tb;
    });
  }, [vms, search, filters, sort]);

  const matrix = useMemo(() => buildHistoryMatrix(vms), [vms]);
  const galleryGroups = useMemo(() => groupMediaByDate(filtered), [filtered]);
  const dateNavGroups = useMemo<DateRailGroup[]>(
    () =>
      galleryGroups.map((g) => ({
        date: g.date,
        modalities: Array.from(
          new Set(g.studies.map((s) => s.vm.clinicalModality).filter(Boolean) as ClinicalModality[])
        ),
      })),
    [galleryGroups]
  );

  // Comparação é sempre selecionada na grade clínica (estudo → objetos).
  useEffect(() => {
    if (comparison.active) setView("grid");
  }, [comparison.active]);

  // Posiciona o browser no study solicitado (ex.: clique na Linha do Tempo).
  useEffect(() => {
    if (!focusExamId) return undefined;
    if (view !== "grid") setView("grid");
    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(`clinical-study-${focusExamId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        setFocusedStudyId(focusExamId);
      }
    });
    const timer = window.setTimeout(() => setFocusedStudyId(null), 2600);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [focusExamId, view]);

  function launchViewer(vm: UnifiedExamVm, object?: ClinicalMediaObject) {
    if (DEMO_MODE) {
      navigate(`/exams/${vm.id}`);
      return;
    }
    const params = new URLSearchParams();
    params.set("patientId", patientId);
    params.set("examId", vm.id);
    if (object?.seriesId) params.set("seriesId", object.seriesId);
    navigate(`/viewer?${params.toString()}`);
  }
  function openExam(vm: UnifiedExamVm) {
    launchViewer(vm);
  }
  function openImages(vm: UnifiedExamVm) {
    openExam(vm);
  }
  function openReport(vm: UnifiedExamVm) {
    if (vm.reportId) navigate(`/reports/${vm.reportId}`);
    else openExam(vm);
  }

  /** Smart Clinical Viewer Launch — abre um objeto pelo destino apropriado. */
  function openObject(object: ClinicalMediaObject, vm: UnifiedExamVm) {
    const objects = buildMediaObjects(vm);
    const at = objects.findIndex((o) => o.id === object.id);
    setLauncher({ vm, objects, index: at >= 0 ? at : 0 });
  }

  function goToDate(date: string) {
    if (typeof document === "undefined") return;
    const el = document.getElementById(`clinical-date-${date}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const allExamIds = filtered.map((v) => `exam:${v.id}`);
  const selectAllTargets = (): ClinicalSelectionItem[] => filtered.map((v) => examSelectionItem(v));
  const selectedVisibleCount = allExamIds.filter((id) => selection.has(id)).length;
  const allSelected = allExamIds.length > 0 && selectedVisibleCount === allExamIds.length;
  const someSelected = selectedVisibleCount > 0 && !allSelected;
  const toggleAll = () => selection.toggleAll(selectAllTargets());

  function openSingleSelection() {
    if (selection.count !== 1) return;
    const only = selection.items[0];
    const vm = vms.find((v) => v.id === only.examId);
    if (vm) openExam(vm);
  }

  // ── Clinical History Matrix handlers ─────────────────────
  function selectMatrixDate(date: string) {
    setFilters((f) => (f.date === date && !f.modality ? { ...f, date: null } : { ...f, date, modality: null }));
  }
  function selectMatrixCell(date: string, modality: ClinicalModality) {
    setFilters((f) =>
      f.date === date && f.modality === modality ? { ...f, date: null, modality: null } : { ...f, date, modality }
    );
  }
  function clearMatrixFilter() {
    setFilters((f) => ({ ...f, date: null, modality: null }));
  }

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.date)
    activeChips.push({
      key: "date",
      label: formatDate(`${filters.date}T00:00:00.000Z`),
      clear: () => setFilters((f) => ({ ...f, date: null })),
    });
  if (filters.modality)
    activeChips.push({
      key: "modality",
      label:
        filters.modality === OTHER_MODALITY
          ? t("patient.unified.filter.otherModality")
          : modalityMeta(filters.modality as ClinicalModality).label,
      clear: () => setFilters((f) => ({ ...f, modality: null })),
    });
  if (filters.eye)
    activeChips.push({ key: "eye", label: t(`eye.${filters.eye}`), clear: () => setFilters((f) => ({ ...f, eye: null })) });
  if (filters.period)
    activeChips.push({
      key: "period",
      label:
        filters.period === "custom" && (filters.dateFrom || filters.dateTo)
          ? `${formatDate(filters.dateFrom ? `${filters.dateFrom}T00:00:00.000Z` : null)} – ${formatDate(
              filters.dateTo ? `${filters.dateTo}T00:00:00.000Z` : null
            )}`
          : t(`patient.unified.filter.period.${filters.period}`),
      clear: () => setFilters((f) => ({ ...f, period: null, dateFrom: null, dateTo: null })),
    });
  if (filters.device)
    activeChips.push({ key: "device", label: filters.device, clear: () => setFilters((f) => ({ ...f, device: null })) });
  if (filters.hasReport)
    activeChips.push({
      key: "hasReport",
      label: `${t("patient.unified.filter.hasReport")}: ${t(
        filters.hasReport === "yes" ? "patient.unified.filter.yes" : "patient.unified.filter.no"
      )}`,
      clear: () => setFilters((f) => ({ ...f, hasReport: null })),
    });
  if (filters.reportStatus)
    activeChips.push({
      key: "report",
      label: t(`patient.unified.filter.reportStatus.${filters.reportStatus}`),
      clear: () => setFilters((f) => ({ ...f, reportStatus: null })),
    });

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setSearch("");
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className={GRID_COLS}>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-lg border border-background-200 bg-background-50">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-2 p-2.5">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-2.5 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-background-200 bg-background-50">
        <ErrorState message={t("error.description")} onRetry={onReload} />
      </div>
    );
  }

  const resultsHeader = filtered.length > 0 && (
    <div className="mb-3 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={toggleAll}
        aria-label={t("patient.unified.selectAll")}
        aria-checked={someSelected ? "mixed" : allSelected}
        role="checkbox"
        className="flex items-center gap-1.5 text-xs font-medium text-foreground-500 hover:text-foreground-900"
      >
        <i
          className={`${
            allSelected
              ? "ri-checkbox-fill text-primary-600"
              : someSelected
                ? "ri-checkbox-indeterminate-line text-primary-600"
                : "ri-checkbox-blank-line"
          } text-base`}
          aria-hidden="true"
        />
        {t("patient.unified.selectAll")}
      </button>
      <span className="text-xs text-foreground-500">{t("patient.unified.results", { count: filtered.length })}</span>
    </div>
  );

  const emptyState =
    vms.length === 0 ? (
      <div className="rounded-lg border border-background-200 bg-background-50">
        <EmptyState icon="ri-scan-2-line" title={t("patient.unified.empty.none")} />
      </div>
    ) : filtered.length === 0 ? (
      <div className="rounded-lg border border-background-200 bg-background-50">
        <EmptyState
          icon="ri-filter-off-line"
          title={t("patient.unified.empty.filtered")}
          action={
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 transition-colors hover:bg-background-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              <i className="ri-filter-off-line mr-1.5" aria-hidden="true" />
              {t("patient.unified.clearFilters")}
            </button>
          }
        />
      </div>
    ) : null;

  return (
    <div className={drag.dragging ? "select-none" : undefined}>
      {/* Toolbar */}
      <div className="mb-4 rounded-lg border border-background-200 bg-background-50 p-4">
        <h2 className="font-heading text-lg font-bold text-foreground-950">{t("patient.unified.title")}</h2>
        <p className="mt-0.5 text-xs text-foreground-500">{t("patient.unified.subtitle")}</p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foreground-400" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("patient.unified.searchPlaceholder")}
              className="w-full rounded-md border border-background-200 bg-background-50 py-2 pl-9 pr-3 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
            />
          </div>

          <ClinicalFiltersPopover
            value={filters}
            onChange={setFilters}
            onClear={() => setFilters(EMPTY_FILTERS)}
            modalityOptions={modalityOptions}
            deviceOptions={deviceOptions}
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label={t("patient.unified.sortLabel")}
            className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-800 focus:border-primary-400 focus:outline-none"
          >
            <option value="desc">{t("patient.unified.sort.newest")}</option>
            <option value="asc">{t("patient.unified.sort.oldest")}</option>
            <option value="modality">{t("patient.unified.sort.modality")}</option>
            <option value="device">{t("patient.unified.sort.device")}</option>
          </select>

          <div className="flex items-center gap-1 rounded-full border border-background-200 p-1">
            {(["grid", "list"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                disabled={comparison.active}
                aria-label={t(VIEW_LABELS[mode])}
                title={t(VIEW_LABELS[mode])}
                aria-pressed={view === mode}
                className={`flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  view === mode ? "bg-primary-100 text-primary-700" : "text-foreground-500 hover:bg-background-100"
                }`}
              >
                <i className={VIEW_ICONS[mode]} aria-hidden="true" />
                <span className="hidden lg:inline">{t(VIEW_LABELS[mode])}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => (comparison.active ? comparison.exit() : comparison.enter())}
            aria-pressed={comparison.active}
            title={t("patient.compare.enterTooltip")}
            className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
              comparison.active
                ? "bg-accent-500 text-background-50 hover:bg-accent-600 dark:text-foreground-950"
                : "border border-background-200 text-foreground-700 hover:bg-background-100"
            }`}
          >
            <i className="ri-layout-column-line" aria-hidden="true" />
            {t("patient.unified.action.compare")}
          </button>
        </div>

        {isFilterActive(filters) && activeChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
              {t("patient.unified.filter.active")}
            </span>
            {activeChips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={c.clear}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-primary-200 bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700 hover:bg-primary-100"
              >
                {c.label}
                <i className="ri-close-line text-sm" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium text-foreground-500 hover:text-foreground-900"
            >
              {t("patient.unified.clearFilters")}
            </button>
          </div>
        )}
      </div>

      {/* Clinical History Matrix */}
      <ImagingHistoryMatrix
        matrix={matrix}
        selectedDate={filters.date}
        selectedModality={filters.modality}
        onSelectDate={selectMatrixDate}
        onSelectCell={selectMatrixCell}
        onClear={clearMatrixFilter}
      />

      {comparison.active ? (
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
      ) : (
        <ClinicalSelectionTray
          count={selection.count}
          canOpen={selection.count === 1}
          canCompare={canCompare}
          dragging={drag.dragging}
          overDropTarget={drag.overDropTarget}
          registerDropTarget={drag.registerDropTarget}
          onOpen={openSingleSelection}
          onCompare={() => comparison.enter(seedCompareEntries)}
          onSecondOpinion={() => launchSecondOpinion(examPayload)}
          onSelectAll={toggleAll}
          onClear={selection.clear}
        />
      )}

      {/* Date navigation + results */}
      <div className="lg:flex lg:gap-5">
        {view === "grid" && (
          <ClinicalDateRail
            layout="rail"
            className="hidden lg:block lg:w-56 lg:shrink-0"
            groups={dateNavGroups}
            onNavigate={goToDate}
          />
        )}

        <div className="min-w-0 flex-1">
          {view === "grid" && (
            <ClinicalDateRail layout="strip" className="mb-3 lg:hidden" groups={dateNavGroups} onNavigate={goToDate} />
          )}

          {resultsHeader}

          {emptyState ? (
            emptyState
          ) : view === "grid" ? (
            <ClinicalMediaGallery
              groups={galleryGroups}
              selection={selection}
              focusedStudyId={focusedStudyId}
              expandedStudies={expandedStudies}
              onToggleStudyExpand={(examId) => setExpandedStudies((prev) => ({ ...prev, [examId]: !prev[examId] }))}
              collapsedStudies={collapsedStudies}
              onToggleStudyCollapse={(examId) => setCollapsedStudies((prev) => ({ ...prev, [examId]: !prev[examId] }))}
              onOpenExam={openExam}
              onOpenReport={openReport}
              onOpenObject={openObject}
              onStartDrag={handleStartDrag}
              dragSourceId={drag.dragging ? drag.sourceId : null}
              compareMode={comparison.active}
              compareRoleOf={comparison.roleOf}
              onCompareSelect={(vm) => comparison.toggle(entryFromExamVm(vm))}
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((vm) => (
                <ExamClinicalCard
                  key={vm.id}
                  vm={vm}
                  mode="list"
                  expanded={Boolean(expanded[vm.id])}
                  onToggleExpand={() => setExpanded((e) => ({ ...e, [vm.id]: !e[vm.id] }))}
                  selection={selection}
                  onOpenExam={openExam}
                  onOpenReport={openReport}
                  onOpenImages={openImages}
                  onStartDrag={handleStartDrag}
                  isDragSource={drag.dragging && drag.sourceId === vm.id}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {drag.dragging && <ClinicalDragPreview items={drag.items} setNode={drag.setPreviewNode} />}

      {launcher && (
        <ClinicalObjectLauncher
          patientName={patientName}
          vm={launcher.vm}
          objects={launcher.objects}
          index={launcher.index}
          onIndexChange={(index) => setLauncher((l) => (l ? { ...l, index } : l))}
          onClose={() => setLauncher(null)}
          onOpenViewer={(object) => {
            const vm = launcher.vm;
            setLauncher(null);
            launchViewer(vm, object);
          }}
          onOpenReport={() => {
            const vm = launcher.vm;
            setLauncher(null);
            openReport(vm);
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[9998] -translate-x-1/2 rounded-md border border-primary-200 bg-background-50 px-4 py-2.5 text-sm font-medium text-foreground-800 shadow-lg">
          <i className="ri-checkbox-circle-line mr-1.5 text-primary-600" aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  );
}