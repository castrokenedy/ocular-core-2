import { useTranslation } from "react-i18next";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import type { ClinicalSelectionStore } from "@/types/clinicalSelection";
import type { CompareRole } from "@/pages/patients/detail/components/compare/comparisonModel";
import ClinicalMediaCard from "./ClinicalMediaCard";
import type { ClinicalMediaObject, MediaDateGroup } from "./clinicalMediaModel";
import { examSelectionItem, type UnifiedExamVm } from "./examWorkspaceModel";
import type { PointerEvent as ReactPointerEvent } from "react";

interface Props {
  groups: MediaDateGroup[];
  selection: ClinicalSelectionStore;
  /** Study em destaque (vindo da Linha do Tempo). */
  focusedStudyId?: string | null;
  /** Estudos expandidos (mostram todos os objetos além do limite). */
  expandedStudies: Record<string, boolean>;
  onToggleStudyExpand: (examId: string) => void;
  /** Estudos recolhidos (ocultam a grade de objetos). */
  collapsedStudies: Record<string, boolean>;
  onToggleStudyCollapse: (examId: string) => void;
  onOpenExam: (vm: UnifiedExamVm) => void;
  onOpenReport: (vm: UnifiedExamVm) => void;
  /** Abre um objeto clínico específico via camada de roteamento (Smart Launch). */
  onOpenObject?: (object: ClinicalMediaObject, vm: UnifiedExamVm) => void;
  onStartDrag: (e: ReactPointerEvent, vm: UnifiedExamVm) => void;
  dragSourceId: string | null;
  /** Modo de seleção longitudinal (comparação). */
  compareMode?: boolean;
  compareRoleOf?: (examId: string) => CompareRole | null;
  onCompareSelect?: (vm: UnifiedExamVm) => void;
}

/** Quantos objetos são exibidos por study antes do "+ N". */
const STUDY_VISIBLE_LIMIT = 6;

function StudyCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-label={label}
      aria-checked={indeterminate ? "mixed" : checked}
      role="checkbox"
      className="flex h-5 w-5 items-center justify-center"
    >
      <i
        className={`${
          checked
            ? "ri-checkbox-fill text-primary-600"
            : indeterminate
              ? "ri-checkbox-indeterminate-line text-primary-600"
              : "ri-checkbox-blank-line text-foreground-300"
        } text-base`}
        aria-hidden="true"
      />
    </button>
  );
}

export default function ClinicalMediaGallery({
  groups,
  selection,
  focusedStudyId,
  expandedStudies,
  onToggleStudyExpand,
  collapsedStudies,
  onToggleStudyCollapse,
  onOpenExam,
  onOpenReport,
  onOpenObject,
  onStartDrag,
  dragSourceId,
  compareMode = false,
  compareRoleOf,
  onCompareSelect,
}: Props) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.date} id={`clinical-date-${group.date}`} className="scroll-mt-6">
          {/* Cabeçalho da data */}
          <div className="mb-2.5 flex items-center gap-3">
            <h3 className="whitespace-nowrap text-sm font-bold uppercase tracking-wide text-foreground-800">
              {group.date === "unknown" ? t("patient.unified.matrix.dateColumn") : formatDate(`${group.date}T00:00:00.000Z`)}
            </h3>
            <span className="whitespace-nowrap rounded-full bg-background-100 px-2 py-0.5 text-[11px] font-medium text-foreground-500">
              {t("patient.unified.group.items", { count: group.count })}
            </span>
            <span className="h-px flex-1 bg-background-200" />
          </div>

          {/* Studies dentro da data */}
          <div className="space-y-4">
            {group.studies.map((study) => {
              const vm = study.vm;
              const item = examSelectionItem(vm);
              const selected = selection.has(item.id);
              const expanded = Boolean(expandedStudies[vm.id]);
              const collapsed = Boolean(collapsedStudies[vm.id]);
              const visible = expanded ? study.objects : study.objects.slice(0, STUDY_VISIBLE_LIMIT);
              const hidden = study.objects.length - visible.length;
              const compareRole: CompareRole | null = compareMode ? compareRoleOf?.(vm.id) ?? null : null;
              const compareBorder =
                compareRole === "baseline"
                  ? "border-accent-400 ring-2 ring-accent-200"
                  : compareRole === "followUp"
                    ? "border-secondary-400 ring-2 ring-secondary-200"
                    : "border-background-200/70";
              return (
                <div
                  key={study.examId}
                  id={`clinical-study-${study.examId}`}
                  className={`scroll-mt-6 rounded-lg border bg-background-50 p-3 transition-colors ${
                    compareMode
                      ? compareBorder
                      : focusedStudyId === study.examId
                        ? "border-primary-400 ring-2 ring-primary-200"
                        : "border-background-200/70"
                  }`}
                >
                  {/* Label discreto do study */}
                  <div className="mb-2.5 flex items-center gap-2">
                    {compareMode ? (
                      <button
                        type="button"
                        onClick={() => onCompareSelect?.(vm)}
                        aria-pressed={Boolean(compareRole)}
                        title={
                          compareRole === "baseline"
                            ? t("patient.compare.baseline")
                            : compareRole === "followUp"
                              ? t("patient.compare.followUp")
                              : t("patient.compare.selectStudy")
                        }
                        className={`flex h-5 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[10px] font-bold uppercase tracking-wide transition-colors ${
                          compareRole === "baseline"
                            ? "bg-accent-500 text-background-50"
                            : compareRole === "followUp"
                              ? "bg-secondary-500 text-background-50"
                              : "border border-background-300 text-foreground-500 hover:bg-background-100"
                        }`}
                      >
                        <i className={compareRole ? "ri-checkbox-circle-fill" : "ri-add-circle-line"} aria-hidden="true" />
                        {compareRole === "baseline"
                          ? t("patient.compare.baseline")
                          : compareRole === "followUp"
                            ? t("patient.compare.followUp")
                            : t("patient.compare.selectShort")}
                      </button>
                    ) : (
                      <StudyCheckbox
                        checked={selected}
                        indeterminate={false}
                        onChange={() => selection.toggle(item)}
                        label={vm.type}
                      />
                    )}
                    <span className="text-xs font-semibold uppercase tracking-wide text-foreground-600">
                      {examTypeLabel(vm.type)}
                    </span>
                    {vm.eye && (
                      <span className="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-500">
                        {t(`eye.${vm.eye}`)}
                      </span>
                    )}
                    <span className="text-[11px] text-foreground-400">
                      {t("patient.unified.study.objects", { count: study.objects.length })}
                    </span>
                    <div className="ml-auto flex items-center gap-2">
                      {vm.device && (
                        <span className="hidden max-w-[40%] truncate text-[11px] text-foreground-400 sm:block">{vm.device}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleStudyCollapse(vm.id)}
                        aria-expanded={!collapsed}
                        title={collapsed ? t("patient.unified.study.expand") : t("patient.unified.study.collapse")}
                        className="flex h-6 items-center gap-1 whitespace-nowrap rounded-md border border-background-200 px-1.5 text-[11px] font-medium text-foreground-500 transition-colors hover:bg-background-100"
                      >
                        <i className={`${collapsed ? "ri-arrow-down-s-line" : "ri-arrow-up-s-line"} text-sm`} aria-hidden="true" />
                        <span className="hidden sm:inline">
                          {collapsed ? t("patient.unified.expand") : t("patient.unified.collapse")}
                        </span>
                      </button>
                    </div>
                  </div>

                  {!collapsed && (
                    <>
                      {/* Grade de objetos clínicos */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                        {visible.map((object) => (
                          <ClinicalMediaCard
                            key={object.id}
                            object={object}
                            vm={vm}
                            selected={compareMode ? Boolean(compareRole) : selected}
                            onToggleSelect={() => (compareMode ? onCompareSelect?.(vm) : selection.toggle(item))}
                            onOpen={() => (onOpenObject ? onOpenObject(object, vm) : onOpenExam(vm))}
                            onOpenReport={() => (object.isReport && onOpenObject ? onOpenObject(object, vm) : onOpenReport(vm))}
                            onStartDrag={onStartDrag}
                            isDragSource={dragSourceId === vm.id}
                            compareMode={compareMode}
                            compareRole={compareRole}
                          />
                        ))}
                      </div>

                      {hidden > 0 && (
                        <button
                          type="button"
                          onClick={() => onToggleStudyExpand(vm.id)}
                          className="mt-2.5 flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 py-1.5 text-xs font-medium text-foreground-600 hover:bg-background-100"
                        >
                          <i className="ri-add-line" aria-hidden="true" />
                          {t("patient.unified.study.more", { count: hidden })}
                        </button>
                      )}
                      {expanded && study.objects.length > STUDY_VISIBLE_LIMIT && (
                        <button
                          type="button"
                          onClick={() => onToggleStudyExpand(vm.id)}
                          className="mt-2.5 flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 py-1.5 text-xs font-medium text-foreground-600 hover:bg-background-100"
                        >
                          <i className="ri-arrow-up-s-line" aria-hidden="true" />
                          {t("patient.unified.collapse")}
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}