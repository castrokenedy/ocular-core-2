import { useTranslation } from "react-i18next";
import { modalityMeta } from "@/lib/imagingModalities";
import { formatDate } from "@/lib/i18nFormat";
import MediaSurface from "./MediaSurface";
import type { ClinicalMediaObject } from "@/pages/patients/detail/components/unified/clinicalMediaModel";

interface Props {
  object: ClinicalMediaObject | null;
  onOpenViewer: (object: ClinicalMediaObject) => void;
}

/** Área central — pré-visualização ampliada do objeto clínico selecionado. */
export default function MediaPreviewPane({ object, onOpenViewer }: Props) {
  const { t } = useTranslation();

  if (!object) {
    return (
      <section className="flex min-h-[320px] flex-1 flex-col items-center justify-center rounded-lg border border-background-200 bg-background-50 px-6 py-16 text-center">
        <i className="ri-image-2-line mb-3 text-4xl text-foreground-300" aria-hidden="true" />
        <p className="text-sm text-foreground-500">{t("secondOpinion.workspace.selectPreview")}</p>
      </section>
    );
  }

  const label = t(object.labelKey);
  const modality = modalityMeta(object.clinicalModality);
  const needsViewer = !object.isReport && object.kind !== "document";

  return (
    <section className="flex min-h-[320px] flex-1 flex-col overflow-hidden rounded-lg border border-background-200 bg-background-950">
      {/* Superfície de preview */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-background-950 p-3">
        <div className="relative aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-md border border-background-800 bg-background-900">
          <MediaSurface object={object} className="h-full w-full" />
          {object.laterality && (
            <span className="absolute right-2 top-2 rounded bg-foreground-950/80 px-2 py-0.5 text-[11px] font-bold tracking-wide text-background-50">
              {object.laterality}
            </span>
          )}
        </div>
      </div>

      {/* Faixa de metadados + ação */}
      <div className="flex flex-wrap items-center gap-3 border-t border-background-800 bg-background-900 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-bold text-background-50">{label}</h3>
            <span className="rounded bg-secondary-500/25 px-1.5 py-0.5 text-[10px] font-bold text-secondary-100">
              {modality.label}
            </span>
            {object.isReport && (
              <span className="rounded bg-accent-500/25 px-1.5 py-0.5 text-[10px] font-bold text-accent-100">
                {t("secondOpinion.workspace.reportTag")}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-background-300">
            {[formatDate(object.acquisitionDate), object.device, object.laterality ? t(`eye.${object.laterality}`) : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        {needsViewer && (
          <button
            type="button"
            onClick={() => onOpenViewer(object)}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-700 bg-background-800 px-3 py-1.5 text-xs font-semibold text-background-100 hover:bg-background-700"
          >
            <i className="ri-focus-3-line" aria-hidden="true" />
            {t("secondOpinion.workspace.openViewer")}
          </button>
        )}
        {!needsViewer && (
          <button
            type="button"
            onClick={() => onOpenViewer(object)}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-700 bg-background-800 px-3 py-1.5 text-xs font-semibold text-background-100 hover:bg-background-700"
          >
            <i className="ri-file-text-line" aria-hidden="true" />
            {t("patient.unified.report.open")}
          </button>
        )}
      </div>
    </section>
  );
}