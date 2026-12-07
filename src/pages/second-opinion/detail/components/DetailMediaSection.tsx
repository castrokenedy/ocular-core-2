import { useTranslation } from "react-i18next";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import MediaSurface from "@/pages/second-opinion/request/components/MediaSurface";
import type { ClinicalMediaObject } from "@/pages/patients/detail/components/unified/clinicalMediaModel";
import type { DetailGroup } from "../types";

interface Props {
  groups: DetailGroup[];
  loading: boolean;
  onPreview: (object: ClinicalMediaObject) => void;
  onOpen: (object: ClinicalMediaObject) => void;
  onOpenViewer: (object: ClinicalMediaObject) => void;
}

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

/** Mídia clínica enviada — exatamente os objetos do estudo, com ações. */
export default function DetailMediaSection({ groups, loading, onPreview, onOpen, onOpenViewer }: Props) {
  const { t } = useTranslation();

  return (
    <section className="rounded-lg border border-background-200 bg-background-50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <i className="ri-archive-2-line text-primary-600" aria-hidden="true" />
        <h2 className="text-xs font-bold uppercase tracking-wide text-foreground-700">
          {t("secondOpinion.detail.clinicalMedia")}
        </h2>
      </div>

      {loading ? (
        <div className={GRID}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-lg bg-background-100" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <p className="rounded-md border border-dashed border-background-300 px-4 py-8 text-center text-sm text-foreground-500">
          {t("secondOpinion.detail.noMedia")}
        </p>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.date}>
              <div className="mb-2 flex items-center gap-3">
                <span className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wide text-foreground-800">
                  {group.date === "unknown"
                    ? t("patient.unified.matrix.dateColumn")
                    : formatDate(`${group.date}T00:00:00.000Z`)}
                </span>
                <span className="h-px flex-1 bg-background-200" />
                <span className="shrink-0 text-[11px] text-foreground-400">
                  {t("patient.unified.study.objects", { count: group.count })}
                </span>
              </div>

              <div className="space-y-4">
                {group.studies.map((study) => (
                  <div key={`${group.date}-${study.examId}`}>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="truncate text-[11px] font-semibold text-foreground-600">
                        {examTypeLabel(study.vm.type)}
                      </span>
                      {study.vm.eye && (
                        <span className="shrink-0 rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-bold text-foreground-500">
                          {t(`eye.${study.vm.eye}`)}
                        </span>
                      )}
                      {study.vm.device && (
                        <span className="hidden truncate text-[10px] text-foreground-400 sm:block">
                          {study.vm.device}
                        </span>
                      )}
                    </div>

                    <div className={GRID}>
                      {study.objects.map((object) => {
                        const label = t(object.labelKey);
                        const isReport = object.isReport || object.kind === "document";
                        return (
                          <div
                            key={object.id}
                            className="group overflow-hidden rounded-lg border border-background-200 bg-background-50 transition-colors hover:border-primary-300"
                          >
                            <button
                              type="button"
                              onClick={() => onPreview(object)}
                              className="relative block aspect-[4/3] w-full cursor-pointer overflow-hidden bg-background-100"
                              aria-label={label}
                            >
                              <MediaSurface object={object} className="h-full w-full" />
                              {object.laterality && (
                                <span className="absolute right-1.5 top-1.5 rounded bg-foreground-950/70 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-background-50">
                                  {object.laterality}
                                </span>
                              )}
                            </button>
                            <div className="px-2.5 py-2">
                              <p className="truncate text-xs font-semibold text-foreground-900">{label}</p>
                            </div>
                            <div className="flex items-center gap-1 border-t border-background-100 px-1.5 py-1.5">
                              <button
                                type="button"
                                onClick={() => onOpen(object)}
                                className="flex flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md bg-primary-500 px-1.5 py-1 text-[10px] font-semibold text-background-50 hover:bg-primary-600"
                              >
                                <i className={isReport ? "ri-file-text-line" : "ri-external-link-line"} aria-hidden="true" />
                                {t("secondOpinion.detail.action.open")}
                              </button>
                              <button
                                type="button"
                                onClick={() => onPreview(object)}
                                title={t("secondOpinion.detail.action.preview")}
                                aria-label={t("secondOpinion.detail.action.preview")}
                                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-background-200 text-foreground-600 hover:bg-background-100"
                              >
                                <i className="ri-eye-line text-sm" aria-hidden="true" />
                              </button>
                              {!isReport && (
                                <button
                                  type="button"
                                  onClick={() => onOpenViewer(object)}
                                  title={t("secondOpinion.detail.action.openViewer")}
                                  aria-label={t("secondOpinion.detail.action.openViewer")}
                                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-background-200 text-foreground-600 hover:bg-background-100"
                                >
                                  <i className="ri-focus-3-line text-sm" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}