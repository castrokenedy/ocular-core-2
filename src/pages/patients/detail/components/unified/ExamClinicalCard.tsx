import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useTranslation } from "react-i18next";
import SyntheticScan from "@/components/feature/SyntheticScan";
import { ExamStatusTag, ReportTag } from "@/pages/exams/components/ExamBadges";
import { modalityMeta } from "@/lib/imagingModalities";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate, formatTime } from "@/lib/i18nFormat";
import type { ClinicalSelectionStore } from "@/types/clinicalSelection";
import { examSelectionItem, seriesSelectionItem, type UnifiedExamVm } from "./examWorkspaceModel";

interface Props {
  vm: UnifiedExamVm;
  mode: "list" | "grid";
  expanded: boolean;
  onToggleExpand: () => void;
  selection: ClinicalSelectionStore;
  onOpenExam: (vm: UnifiedExamVm) => void;
  onOpenReport: (vm: UnifiedExamVm) => void;
  onOpenImages: (vm: UnifiedExamVm) => void;
  /** Inicia um drag clínico a partir deste card. */
  onStartDrag: (e: ReactPointerEvent, vm: UnifiedExamVm) => void;
  /** true quando este card é a origem do drag em andamento (para o dim). */
  isDragSource: boolean;
}

const examItem = examSelectionItem;
const seriesItem = seriesSelectionItem;

function Thumb({ vm, size }: { vm: UnifiedExamVm; size: string }) {
  const label = examTypeLabel(vm.type);
  return (
    <div className={`${size} shrink-0 overflow-hidden rounded-md border border-background-200 bg-background-100`}>
      {vm.thumbnailUrl ? (
        <img
          src={vm.thumbnailUrl}
          alt={label}
          title={`${label} ${vm.eye ?? ""}`}
          className="h-full w-full object-cover"
        />
      ) : (
        <SyntheticScan kind={vm.scanKind} seed={vm.scanSeed} />
      )}
    </div>
  );
}

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      aria-label={label}
      aria-checked={checked}
      role="checkbox"
      className="flex h-5 w-5 shrink-0 items-center justify-center"
    >
      <i
        className={`${checked ? "ri-checkbox-fill text-primary-600" : "ri-checkbox-blank-circle-line text-foreground-300"} text-lg`}
        aria-hidden="true"
      />
    </button>
  );
}

export default function ExamClinicalCard({
  vm,
  mode,
  expanded,
  onToggleExpand,
  selection,
  onOpenExam,
  onOpenReport,
  onOpenImages,
  onStartDrag,
  isDragSource,
}: Props) {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const selected = selection.has(examItem(vm).id);
  const modality = modalityMeta(vm.clinicalModality);
  const typeLabel = examTypeLabel(vm.type);
  const reportAvailable = vm.reportStatus !== "pending";

  const meta = [
    vm.performedAt ? formatDate(vm.performedAt) : "—",
    vm.performedAt ? formatTime(vm.performedAt) : null,
    vm.device,
  ].filter(Boolean) as string[];

  const counts = [
    t("patient.unified.series", { count: vm.seriesCount }),
    t("patient.unified.images", { count: vm.imageCount }),
  ];

  const menu = [
    { icon: "ri-focus-3-line", label: t("patient.unified.menu.open"), run: () => onOpenExam(vm) },
    { icon: "ri-image-2-line", label: t("patient.unified.menu.viewImages"), run: () => onOpenImages(vm) },
    { icon: "ri-checkbox-multiple-line", label: t("patient.unified.menu.select"), run: () => selection.toggle(examItem(vm)) },
    { icon: "ri-information-line", label: t("patient.unified.menu.details"), run: () => onOpenExam(vm) },
  ];

  const actionsMenu = (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label={t("patient.unified.action.more")}
        className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-500 transition-colors hover:bg-background-100 hover:text-foreground-900"
      >
        <i className="ri-more-2-line" aria-hidden="true" />
      </button>
      {menuOpen && (
        <div className="absolute right-0 z-30 mt-1 w-52 overflow-hidden rounded-lg border border-background-200 bg-background-50 shadow-lg">
          {menu.map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                m.run();
              }}
              className="flex w-full items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-left text-sm text-foreground-700 transition-colors hover:bg-background-100"
            >
              <i className={`${m.icon} text-base text-foreground-400`} aria-hidden="true" />
              {m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const statusRow = (
    <div className="flex flex-wrap items-center gap-1.5">
      {vm.eye && (
        <span className="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-500">
          {t(`eye.${vm.eye}`)}
        </span>
      )}
      <span className="rounded bg-secondary-100 px-1.5 py-0.5 text-[10px] font-semibold text-secondary-800">
        {modality.short}
      </span>
      <ExamStatusTag status={vm.status} />
      <ReportTag status={vm.reportStatus} />
      {reportAvailable && (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary-600">
          <i className="ri-file-text-line" aria-hidden="true" />
          {t("patient.unified.report.available")}
        </span>
      )}
    </div>
  );

  const seriesList = expanded && (
    <ul className="mt-3 divide-y divide-background-100 border-t border-background-100">
      {vm.series.map((s) => {
        const sItem = seriesItem(vm, s);
        const sSelected = selection.has(sItem.id);
        const imgItem = s.image
          ? { id: `image:${s.image.id}`, type: "image" as const, examId: vm.id, seriesId: s.id, imageId: s.image.id, label: s.image.filename, date: vm.performedAt, laterality: s.eye, modality: s.modalityCode }
          : null;
        const imgSelected = imgItem ? selection.has(imgItem.id) : false;
        return (
          <li key={s.id} className="flex items-center gap-3 py-2.5">
            <Checkbox checked={sSelected} onChange={() => selection.toggle(sItem)} label={s.label} />
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-background-200 bg-background-100">
              {s.image?.url ? (
                <img src={s.image.url} alt={s.label} className="h-full w-full object-cover" />
              ) : (
                <SyntheticScan kind={s.scanKind} seed={s.scanSeed} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground-800">{s.label}</p>
              <p className="text-[11px] text-foreground-400">
                {s.eye ? `${s.eye} · ` : ""}
                {t("patient.unified.images", { count: s.imageCount })}
              </p>
            </div>
            {imgItem && (
              <button
                type="button"
                onClick={() => selection.toggle(imgItem)}
                className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  imgSelected
                    ? "border-primary-400 bg-primary-100 text-primary-800"
                    : "border-background-200 text-foreground-500 hover:bg-background-100"
                }`}
              >
                {t("patient.unified.selectImage")}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );

  const dragClass = isDragSource ? "opacity-65" : "";

  if (mode === "grid") {
    return (
      <div
        data-clinical-item={vm.id}
        onPointerDown={(e) => onStartDrag(e, vm)}
        className={`cursor-grab overflow-hidden rounded-lg border bg-background-50 transition-[opacity,border-color] active:cursor-grabbing ${dragClass} ${
          selected ? "border-primary-400 ring-1 ring-primary-200" : "border-background-200 hover:border-primary-200"
        }`}
      >
        <div className="relative">
          <div className="aspect-[4/3] w-full overflow-hidden bg-background-100">
            {vm.thumbnailUrl ? (
              <img src={vm.thumbnailUrl} alt={typeLabel} title={`${typeLabel} ${vm.eye ?? ""}`} className="h-full w-full object-cover" />
            ) : (
              <SyntheticScan kind={vm.scanKind} seed={vm.scanSeed} />
            )}
          </div>
          <div className="absolute left-2 top-2 rounded-md bg-background-50/90 p-0.5 shadow-sm">
            <Checkbox checked={selected} onChange={() => selection.toggle(examItem(vm))} label={typeLabel} />
          </div>
        </div>
        <div className="p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-foreground-900">{typeLabel}</p>
            {actionsMenu}
          </div>
          <p className="mt-1 text-xs text-foreground-500">{meta.join(" · ")}</p>
          <div className="mt-2">{statusRow}</div>
          <p className="mt-2 text-[11px] text-foreground-400">{counts.join(" · ")}</p>
          <div className="mt-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenExam(vm)}
              className="flex-1 whitespace-nowrap rounded-md border border-background-200 px-2.5 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100 hover:text-primary-600"
            >
              <i className="ri-focus-3-line mr-1" aria-hidden="true" />
              {t("patient.unified.action.open")}
            </button>
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={expanded ? t("patient.unified.collapse") : t("patient.unified.expand")}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-600 hover:bg-background-100"
            >
              <i className={`${expanded ? "ri-arrow-up-s-line" : "ri-arrow-down-s-line"}`} aria-hidden="true" />
            </button>
          </div>
          {seriesList}
        </div>
      </div>
    );
  }

  return (
    <div
      data-clinical-item={vm.id}
      onPointerDown={(e) => onStartDrag(e, vm)}
      className={`cursor-grab rounded-lg border bg-background-50 px-4 py-3.5 transition-[opacity,border-color] active:cursor-grabbing ${dragClass} ${
        selected ? "border-primary-400 ring-1 ring-primary-200" : "border-background-200 hover:border-primary-200"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="pt-0.5">
          <Checkbox checked={selected} onChange={() => selection.toggle(examItem(vm))} label={typeLabel} />
        </div>
        <span className="mt-0.5 hidden text-foreground-300 sm:block" aria-hidden="true">
          <i className="ri-draggable text-lg" />
        </span>
        <Thumb vm={vm} size="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-foreground-950">{typeLabel}</p>
          </div>
          <p className="mt-1 text-xs text-foreground-500">{meta.join(" · ")}</p>
          <div className="mt-2">{statusRow}</div>
          <p className="mt-2 text-[11px] text-foreground-400">{counts.join(" · ")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenExam(vm)}
            className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100 hover:text-primary-600"
          >
            <i className="ri-focus-3-line mr-1" aria-hidden="true" />
            {t("patient.unified.action.open")}
          </button>
          {reportAvailable && vm.reportId && (
            <button
              type="button"
              onClick={() => onOpenReport(vm)}
              className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100 hover:text-primary-600"
            >
              <i className="ri-file-text-line mr-1" aria-hidden="true" />
              {t("patient.unified.report.open")}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={expanded ? t("patient.unified.collapse") : t("patient.unified.expand")}
            title={expanded ? t("patient.unified.collapse") : t("patient.unified.expand")}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-600 hover:bg-background-100"
          >
            <i className={`${expanded ? "ri-arrow-up-s-line" : "ri-arrow-down-s-line"}`} aria-hidden="true" />
          </button>
          {actionsMenu}
        </div>
      </div>
      {seriesList}
    </div>
  );
}