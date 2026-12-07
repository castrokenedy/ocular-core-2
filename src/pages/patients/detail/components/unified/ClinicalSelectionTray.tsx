import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  count: number;
  canOpen: boolean;
  canCompare: boolean;
  dragging: boolean;
  overDropTarget: boolean;
  registerDropTarget: (el: HTMLElement | null) => void;
  onOpen: () => void;
  onCompare: () => void;
  onSecondOpinion: () => void;
  onSelectAll: () => void;
  onClear: () => void;
}

/**
 * Clinical Selection Tray (Sprint 3.1B).
 *
 * Evolução da barra contextual da 3.1A: aparece apenas com seleção, expõe as
 * ações clínicas e — durante um drag — transforma "Segunda Opinião" em um drop
 * target claramente identificável. As ações sem implementação real (Baixar /
 * Imprimir-PDF) ficam desabilitadas com tooltip, nunca simulam execução.
 */
export default function ClinicalSelectionTray({
  count,
  canOpen,
  canCompare,
  dragging,
  overDropTarget,
  registerDropTarget,
  onOpen,
  onCompare,
  onSecondOpinion,
  onSelectAll,
  onClear,
}: Props) {
  const { t } = useTranslation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (count <= 0) return null;

  const prep = (icon: string, label: string, tooltip: string) => (
    <button
      type="button"
      disabled
      title={tooltip}
      className="flex cursor-not-allowed items-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-3 py-1.5 text-xs font-medium text-foreground-400"
    >
      <i className={icon} aria-hidden="true" />
      {label}
    </button>
  );

  return (
    <div
      className={`mb-4 flex flex-wrap items-center gap-2 rounded-lg border px-4 py-2.5 transition-colors ${
        dragging ? "border-primary-400 bg-primary-50" : "border-primary-200 bg-primary-50/70"
      } max-lg:sticky max-lg:bottom-3`}
    >
      <span className="flex items-center gap-2 text-sm font-semibold text-primary-800">
        <i className="ri-checkbox-multiple-line text-base" aria-hidden="true" />
        {t("patient.unified.action.selected", { count })}
      </span>

      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpen}
          disabled={!canOpen}
          title={canOpen ? t("patient.unified.action.open") : t("patient.unified.action.openTooltip")}
          className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 disabled:cursor-not-allowed disabled:opacity-50 dark:text-foreground-950"
        >
          <i className="ri-focus-3-line" aria-hidden="true" />
          {t("patient.unified.action.open")}
        </button>

        <button
          type="button"
          onClick={onCompare}
          disabled={!canCompare}
          title={canCompare ? t("patient.unified.action.compare") : t("patient.unified.action.compareTooltip")}
          className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="ri-layout-column-line" aria-hidden="true" />
          {t("patient.unified.action.compare")}
        </button>

        {/* Segunda Opinião — também é o drop target do drag clínico. */}
        <button
          type="button"
          ref={registerDropTarget}
          onClick={onSecondOpinion}
          className={`flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
            overDropTarget
              ? "bg-primary-600 text-background-50 ring-2 ring-primary-300 dark:text-foreground-950"
              : dragging
                ? "border-2 border-dashed border-primary-400 bg-primary-100 text-primary-800"
                : "border border-background-200 bg-background-50 text-foreground-700 hover:bg-background-100"
          }`}
        >
          <i className="ri-user-shared-line" aria-hidden="true" />
          {dragging ? (
            <span className="flex flex-col items-start leading-tight">
              <span>{t("patient.unified.dropTarget.label")}</span>
              <span className="text-[10px] font-normal opacity-80">{t("patient.unified.dropTarget.hint")}</span>
            </span>
          ) : (
            t("patient.unified.action.secondOpinion")
          )}
        </button>

        {prep("ri-download-2-line", t("patient.unified.action.download"), t("patient.unified.action.downloadTooltip"))}
        {prep("ri-printer-line", t("patient.unified.action.print"), t("patient.unified.action.printTooltip"))}

        <div className="relative" ref={moreRef}>
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            title={t("patient.unified.action.more")}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-more-2-line" aria-hidden="true" />
            {t("patient.unified.action.more")}
          </button>
          {moreOpen && (
            <div className="absolute bottom-full right-0 z-30 mb-1 w-52 overflow-hidden rounded-lg border border-background-200 bg-background-50 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSelectAll();
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-left text-sm text-foreground-700 hover:bg-background-100"
              >
                <i className="ri-checkbox-multiple-line text-base text-foreground-400" aria-hidden="true" />
                {t("patient.unified.selectAll")}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClear}
          title={t("patient.unified.action.clearSelection")}
          className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground-500 hover:text-foreground-900"
        >
          <i className="ri-close-line" aria-hidden="true" />
          {t("patient.unified.action.clearSelection")}
        </button>
      </div>
    </div>
  );
}