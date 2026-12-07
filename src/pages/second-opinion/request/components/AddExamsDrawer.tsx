import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import ClinicalMediaCard from "@/pages/patients/detail/components/unified/ClinicalMediaCard";
import { groupMediaByDate } from "@/pages/patients/detail/components/unified/clinicalMediaModel";
import type { UnifiedExamVm } from "@/pages/patients/detail/components/unified/examWorkspaceModel";
import type { MediaIndex } from "../workspaceModel";

interface Props {
  open: boolean;
  onClose: () => void;
  index: MediaIndex;
  preselectedObjectIds: string[];
  onAdd: (objectIds: string[]) => void;
}

const GRID = "grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

/**
 * Drawer "+ Adicionar exames" — reaproveita o Clinical Media Browser do paciente
 * (mesmos grupos Date → Study → Objects e o mesmo ClinicalMediaCard). NÃO é uma
 * segunda implementação da galeria.
 */
export default function AddExamsDrawer({ open, onClose, index, preselectedObjectIds, onAdd }: Props) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<Set<string>>(new Set(preselectedObjectIds));
  const [search, setSearch] = useState("");

  // Re-semeia a seleção sempre que o drawer é reaberto.
  useEffect(() => {
    if (open) setPicked(new Set(preselectedObjectIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const groups = useMemo(() => {
    const all = groupMediaByDate(Array.from(index.vms.values()));
    const term = search.trim().toLowerCase();
    if (!term) return all;
    return all
      .map((g) => ({
        ...g,
        studies: g.studies.filter((s) => {
          const hay = [s.vm.type, examTypeLabel(s.vm.type), s.vm.device ?? "", s.vm.eye ?? ""]
            .join(" ")
            .toLowerCase();
          return hay.includes(term);
        }),
      }))
      .filter((g) => g.studies.length > 0);
  }, [index, search]);

  if (!open) return null;

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleStudy = (vm: UnifiedExamVm, objects: { id: string }[]) => {
    setPicked((prev) => {
      const next = new Set(prev);
      const allOn = objects.length > 0 && objects.every((o) => next.has(o.id));
      objects.forEach((o) => (allOn ? next.delete(o.id) : next.add(o.id)));
      return next;
    });
  };

  const noopDrag = () => {};

  return (
    <div className="fixed inset-0 z-[9997]">
      <div className="absolute inset-0 bg-foreground-950/50" onClick={onClose} />
      <div className="absolute right-0 top-0 flex h-full w-full max-w-2xl flex-col bg-background-100">
        <div className="flex items-center gap-3 border-b border-background-200 bg-background-50 px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-sm font-bold text-foreground-950">
              {t("secondOpinion.workspace.addDrawer.title")}
            </h2>
            <p className="text-xs text-foreground-500">{t("secondOpinion.workspace.addDrawer.desc")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("secondOpinion.workspace.addDrawer.close")}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"
          >
            <i className="ri-close-line text-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-background-200 bg-background-50 px-4 py-2.5">
          <div className="relative">
            <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foreground-400" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("patient.unified.searchPlaceholder")}
              className="w-full rounded-md border border-background-200 bg-background-50 py-1.5 pl-9 pr-3 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {groups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <i className="ri-scan-2-line mb-2 text-3xl text-foreground-300" aria-hidden="true" />
              <p className="text-sm text-foreground-500">{t("patient.unified.empty.none")}</p>
            </div>
          ) : (
            <div className="space-y-5">
              {groups.map((group) => (
                <section key={group.date}>
                  <div className="mb-2 flex items-center gap-3">
                    <h3 className="whitespace-nowrap text-xs font-bold uppercase tracking-wide text-foreground-800">
                      {group.date === "unknown"
                        ? t("patient.unified.matrix.dateColumn")
                        : formatDate(`${group.date}T00:00:00.000Z`)}
                    </h3>
                    <span className="h-px flex-1 bg-background-200" />
                  </div>

                  <div className="space-y-3">
                    {group.studies.map((study) => {
                      const selectedCount = study.objects.filter((o) => picked.has(o.id)).length;
                      const allOn = study.objects.length > 0 && selectedCount === study.objects.length;
                      const some = selectedCount > 0 && !allOn;
                      return (
                        <div key={study.examId} className="rounded-lg border border-background-200/70 bg-background-50 p-2.5">
                          <div className="mb-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleStudy(study.vm, study.objects)}
                              role="checkbox"
                              aria-checked={some ? "mixed" : allOn}
                              aria-label={t("patient.unified.selectAll")}
                              className="flex h-5 w-5 cursor-pointer items-center justify-center"
                            >
                              <i
                                className={`${
                                  allOn
                                    ? "ri-checkbox-fill text-primary-600"
                                    : some
                                      ? "ri-checkbox-indeterminate-line text-primary-600"
                                      : "ri-checkbox-blank-line text-foreground-300"
                                } text-base`}
                                aria-hidden="true"
                              />
                            </button>
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-foreground-600">
                              {examTypeLabel(study.vm.type)}
                            </span>
                            {study.vm.eye && (
                              <span className="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-500">
                                {t(`eye.${study.vm.eye}`)}
                              </span>
                            )}
                            <span className="text-[10px] text-foreground-400">
                              {t("patient.unified.study.objects", { count: study.objects.length })}
                            </span>
                          </div>
                          <div className={GRID}>
                            {study.objects.map((object) => (
                              <ClinicalMediaCard
                                key={object.id}
                                object={object}
                                vm={study.vm}
                                selected={picked.has(object.id)}
                                onToggleSelect={() => toggle(object.id)}
                                onOpen={() => toggle(object.id)}
                                onOpenReport={() => toggle(object.id)}
                                onStartDrag={noopDrag}
                                isDragSource={false}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-background-200 bg-background-50 px-4 py-3">
          <span className="text-xs font-medium text-foreground-500">
            {t("secondOpinion.workspace.addDrawer.selected", { count: picked.size })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="whitespace-nowrap rounded-md border border-background-200 px-3.5 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
            >
              {t("secondOpinion.workspace.addDrawer.cancel")}
            </button>
            <button
              type="button"
              onClick={() => {
                onAdd(Array.from(picked));
                onClose();
              }}
              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
            >
              <i className="ri-add-line" aria-hidden="true" />
              {t("secondOpinion.workspace.addDrawer.confirm")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}