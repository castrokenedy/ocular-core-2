import { useTranslation } from "react-i18next";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import MediaSurface from "./MediaSurface";
import type { ComposeDateGroup } from "../workspaceModel";

interface Props {
  groups: ComposeDateGroup[];
  previewId: string | null;
  onSelectPreview: (objectId: string) => void;
  onRemoveObject: (objectId: string) => void;
  onAddMore: () => void;
}

/**
 * Itens clínicos selecionados — agrupados por data → estudo → objetos, com
 * thumbnail, tipo, data e lateralidade. Cada item pode ser removido; o clique
 * troca o item em pré-visualização.
 */
export default function SelectedMediaList({
  groups,
  previewId,
  onSelectPreview,
  onRemoveObject,
  onAddMore,
}: Props) {
  const { t } = useTranslation();

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-background-200 bg-background-50">
      <div className="flex items-center justify-between gap-2 border-b border-background-200 px-4 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wide text-foreground-700">
          {t("secondOpinion.workspace.selectedMedia")}
        </h2>
        <button
          type="button"
          onClick={onAddMore}
          className="flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-2 py-1 text-[11px] font-semibold text-primary-700 hover:bg-primary-100"
        >
          <i className="ri-add-line" aria-hidden="true" />
          {t("secondOpinion.workspace.addMore")}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-background-300 px-4 py-10 text-center">
            <i className="ri-scan-2-line mb-2 text-2xl text-foreground-300" aria-hidden="true" />
            <p className="text-xs font-medium text-foreground-600">{t("secondOpinion.workspace.empty")}</p>
            <p className="mt-1 text-[11px] text-foreground-400">{t("secondOpinion.workspace.emptyHint")}</p>
            <button
              type="button"
              onClick={onAddMore}
              className="mt-3 flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
            >
              <i className="ri-add-line" aria-hidden="true" />
              {t("secondOpinion.workspace.addMore")}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.date}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wide text-foreground-700">
                    {group.date === "unknown"
                      ? t("patient.unified.matrix.dateColumn")
                      : formatDate(`${group.date}T00:00:00.000Z`)}
                  </span>
                  <span className="h-px flex-1 bg-background-200" />
                </div>

                <div className="space-y-2.5">
                  {group.studies.map((study) => (
                    <div key={`${group.date}-${study.examId}`}>
                      <div className="mb-1.5 flex items-center gap-1.5">
                        <span className="truncate text-[11px] font-semibold text-foreground-600">
                          {examTypeLabel(study.vm.type)}
                        </span>
                        {study.vm.eye && (
                          <span className="shrink-0 rounded bg-background-100 px-1 py-0.5 text-[9px] font-bold text-foreground-500">
                            {t(`eye.${study.vm.eye}`)}
                          </span>
                        )}
                        <span className="ml-auto shrink-0 text-[10px] text-foreground-400">
                          {t("patient.unified.study.objects", { count: study.objects.length })}
                        </span>
                      </div>

                      <ul className="space-y-1.5">
                        {study.objects.map((object) => {
                          const active = previewId === object.id;
                          return (
                            <li key={object.id}>
                              <div
                                className={`group flex items-center gap-2.5 rounded-md border p-1.5 transition-colors ${
                                  active
                                    ? "border-primary-400 bg-primary-50/70"
                                    : "border-background-200 bg-background-50 hover:border-primary-300"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => onSelectPreview(object.id)}
                                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                                >
                                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-background-200 bg-background-100">
                                    <MediaSurface object={object} className="h-full w-full" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-xs font-semibold text-foreground-900">
                                      {t(object.labelKey)}
                                    </span>
                                    <span className="block truncate text-[10px] text-foreground-500">
                                      {[object.laterality, object.device].filter(Boolean).join(" · ") ||
                                        formatDate(object.acquisitionDate)}
                                    </span>
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveObject(object.id)}
                                  aria-label={t("secondOpinion.workspace.removeItem")}
                                  title={t("secondOpinion.workspace.removeItem")}
                                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground-400 opacity-0 transition-opacity hover:bg-background-100 hover:text-foreground-900 group-hover:opacity-100 focus:opacity-100"
                                >
                                  <i className="ri-close-line text-base" aria-hidden="true" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}