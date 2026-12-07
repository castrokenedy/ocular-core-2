import { useTranslation } from "react-i18next";
import { modalityMeta } from "@/lib/imagingModalities";
import { formatDate } from "@/lib/i18nFormat";
import MediaSurface from "@/pages/second-opinion/request/components/MediaSurface";
import type { ClinicalMediaObject } from "@/pages/patients/detail/components/unified/clinicalMediaModel";

interface Props {
  object: ClinicalMediaObject | null;
  onClose: () => void;
  onOpen: (object: ClinicalMediaObject) => void;
  onOpenViewer: (object: ClinicalMediaObject) => void;
}

/** Visualização ampliada demonstrativa de um objeto clínico. */
export default function MediaLightbox({ object, onClose, onOpen, onOpenViewer }: Props) {
  const { t } = useTranslation();
  if (!object) return null;

  const label = t(object.labelKey);
  const modality = modalityMeta(object.clinicalModality);
  const isReport = object.isReport || object.kind === "document";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground-950/60" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-background-800 bg-background-950">
        <div className="flex items-center justify-between border-b border-background-800 px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-background-50">{label}</h3>
            <p className="truncate text-[11px] text-background-300">
              {[modality.label, object.device, object.laterality ? t(`eye.${object.laterality}`) : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("secondOpinion.detail.preview.close")}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-background-300 hover:bg-background-800"
          >
            <i className="ri-close-line text-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-background-950 p-4">
          <div className="relative aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-md border border-background-800 bg-background-900">
            <MediaSurface object={object} className="h-full w-full" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-background-800 px-4 py-3">
          <span className="text-[11px] text-background-300">{formatDate(object.acquisitionDate)}</span>
          <div className="flex items-center gap-2">
            {!isReport && (
              <button
                type="button"
                onClick={() => onOpenViewer(object)}
                className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-700 bg-background-800 px-3 py-1.5 text-xs font-semibold text-background-100 hover:bg-background-700"
              >
                <i className="ri-focus-3-line" aria-hidden="true" />
                {t("secondOpinion.detail.action.openViewer")}
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpen(object)}
              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
            >
              <i className={isReport ? "ri-file-text-line" : "ri-external-link-line"} aria-hidden="true" />
              {t("secondOpinion.detail.action.open")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}