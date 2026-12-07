import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import SyntheticScan from "@/components/feature/SyntheticScan";
import type { ClinicalSelectionItem } from "@/types/clinicalSelection";

interface Props {
  items: ClinicalSelectionItem[];
  setNode: (node: HTMLElement | null) => void;
}

/** Preview compacto e premium que segue o cursor durante o drag clínico. */
export default function ClinicalDragPreview({ items, setNode }: Props) {
  const { t } = useTranslation();

  // Máximo visual: 3 miniaturas empilhadas + contador (nunca dezenas).
  const thumbs = items.slice(0, 3);
  const extra = Math.max(0, items.length - thumbs.length);

  return createPortal(
    <div
      ref={setNode}
      className="pointer-events-none fixed left-0 top-0 z-[9999] will-change-transform"
      style={{ transform: "translate3d(-9999px,-9999px,0)" }}
      aria-hidden="true"
    >
      <div className="w-64 rounded-lg border border-primary-700/60 bg-foreground-950/95 p-3 text-background-50 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="flex items-center">
            {thumbs.map((it, i) => (
              <div
                key={it.id}
                className="h-9 w-9 overflow-hidden rounded border border-background-50/20 bg-foreground-900"
                style={{ marginLeft: i === 0 ? 0 : -10, zIndex: thumbs.length - i }}
              >
                {it.thumbnailUrl ? (
                  <img src={it.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <SyntheticScan kind={it.scanKind ?? "oct"} seed={it.scanSeed ?? 0} />
                )}
              </div>
            ))}
            {extra > 0 && (
              <span className="-ml-2.5 flex h-9 w-9 items-center justify-center rounded border border-primary-500/40 bg-primary-500/20 text-[11px] font-bold text-primary-100">
                +{extra}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-background-50">
              {t("patient.unified.action.selected", { count: items.length })}
            </p>
            <p className="flex items-center gap-1 truncate text-[11px] text-primary-200">
              <i className="ri-user-shared-line" aria-hidden="true" />
              {t("patient.unified.drag.ready")}
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}