import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { VIEWER_LAYOUTS, VIEWER_TOOLS, VIEWPORT_SYNC_AXES, SYNC_DISCLAIMER } from "@/lib/viewerWorkspaces";
import type { ViewportLayout, ViewportSyncAxis, ViewportSyncState } from "@/types/imaging";

interface ViewerToolbarProps {
  layout: ViewportLayout;
  onLayoutChange: (layout: ViewportLayout) => void;
  zoomPercent: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onActual: () => void;
  onReset: () => void;
  activeTools: string[];
  onToggleTool: (key: string) => void;
  syncState: ViewportSyncState;
  onToggleSync: (enabled: boolean) => void;
  onToggleSyncAxis: (axis: ViewportSyncAxis) => void;
  onFullscreen: () => void;
  onCompareOdOs?: () => void;
  canCompareOdOs?: boolean;
  onOpenCompare?: () => void;
  compareCount?: number;
  showLayouts?: boolean;
}

const iconBtn = "flex h-6 w-6 items-center justify-center rounded-md text-[13px] transition-colors";
const divider = "mx-0.5 h-4 w-px shrink-0 bg-foreground-800/70";
const groupLabel =
  "mr-0.5 hidden text-[8px] font-semibold uppercase tracking-wider text-foreground-600 2xl:inline";

/**
 * Toolbar do viewer — aparência compacta de workstation clínica.
 * Grupos: ZOOM · MANIPULATION · LAYOUT · ACTIONS.
 * Ferramentas inexistentes ficam disabled com tooltip (nunca simuladas).
 */
export default function ViewerToolbar({
  layout,
  onLayoutChange,
  zoomPercent,
  onZoomIn,
  onZoomOut,
  onFit,
  onActual,
  onReset,
  activeTools,
  onToggleTool,
  syncState,
  onToggleSync,
  onToggleSyncAxis,
  onFullscreen,
  onCompareOdOs,
  canCompareOdOs = false,
  onOpenCompare,
  compareCount = 0,
  showLayouts = true,
}: ViewerToolbarProps) {
  const { t } = useTranslation();
  const [syncOpen, setSyncOpen] = useState(false);
  const syncRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (syncRef.current && !syncRef.current.contains(e.target as Node)) setSyncOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const toolIcon: Record<string, string> = {
    pan: "ri-drag-move-line",
    fit: "ri-fullscreen-line",
    actual: "ri-aspect-ratio-line",
  };

  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-foreground-800/70 px-2 py-1">
      {/* ZOOM */}
      <div className="flex items-center gap-0.5">
        <span className={groupLabel}>{t("workspace.viewer.zoom")}</span>
        <button type="button" onClick={onZoomOut} className={`${iconBtn} text-foreground-200 hover:bg-foreground-800/60`} title={t("workspace.viewer.zoomOut")} aria-label={t("workspace.viewer.zoomOut")}>
          <i className="ri-zoom-out-line" />
        </button>
        <span className="w-10 text-center text-[11px] font-medium tabular-nums text-foreground-300">{zoomPercent}%</span>
        <button type="button" onClick={onZoomIn} className={`${iconBtn} text-foreground-200 hover:bg-foreground-800/60`} title={t("workspace.viewer.zoomIn")} aria-label={t("workspace.viewer.zoomIn")}>
          <i className="ri-zoom-in-line" />
        </button>
        <button type="button" onClick={onFit} className={`${iconBtn} text-foreground-200 hover:bg-foreground-800/60`} title={t("workspace.viewer.fit")} aria-label={t("workspace.viewer.fit")}>
          <i className={toolIcon.fit} />
        </button>
        <button type="button" onClick={onReset} className={`${iconBtn} text-foreground-200 hover:bg-foreground-800/60`} title={t("workspace.viewer.reset")} aria-label={t("workspace.viewer.reset")}>
          <i className="ri-arrow-go-back-line" />
        </button>
      </div>

      <span className={divider} />

      {/* MANIPULATION */}
      <div className="flex items-center gap-0.5">
        <span className={groupLabel}>{t("workspace.viewer.manipulation")}</span>
        <button
          type="button"
          onClick={() => onToggleTool("pan")}
          className={`${iconBtn} ${activeTools.includes("pan") ? "bg-accent-500 text-background-50" : "text-foreground-200 hover:bg-foreground-800/60"}`}
          title={t("workspace.viewer.pan")}
          aria-pressed={activeTools.includes("pan")}
        >
          <i className={toolIcon.pan} />
        </button>
        <button type="button" onClick={onActual} className={`${iconBtn} text-foreground-200 hover:bg-foreground-800/60`} title={t("workspace.viewer.actual")} aria-label={t("workspace.viewer.actual")}>
          <i className={toolIcon.actual} />
        </button>
        {VIEWER_TOOLS.filter((tool) => !["pan", "fit", "actual"].includes(tool.key)).map((tool) => (
          <button
            key={tool.key}
            type="button"
            disabled
            title={t(tool.label)}
            className={`${iconBtn} cursor-not-allowed text-foreground-600`}
          >
            <i className={tool.icon} />
          </button>
        ))}
      </div>

      {showLayouts && (
        <>
          <span className={divider} />
          {/* LAYOUT */}
          <div className="flex items-center gap-0.5">
            <span className={groupLabel}>{t("workspace.viewer.layout")}</span>
            {VIEWER_LAYOUTS.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => onLayoutChange(l.key)}
                title={t("workspace.viewer.layoutTitle", { label: l.label })}
                aria-pressed={layout === l.key}
                className={`${iconBtn} ${layout === l.key ? "bg-accent-500 text-background-50" : "text-foreground-200 hover:bg-foreground-800/60"}`}
              >
                <i className={l.icon} />
              </button>
            ))}
          </div>
        </>
      )}

      {/* ACTIONS */}
      <div className="ml-auto flex flex-wrap items-center gap-1">
        <span className={groupLabel}>{t("workspace.viewer.actions")}</span>

        {/* Synchronize (UI only) */}
        <div className="relative" ref={syncRef}>
          <button
            type="button"
            onClick={() => setSyncOpen((v) => !v)}
            title={t(SYNC_DISCLAIMER)}
            className={`flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium transition-colors ${
              syncState.enabled ? "bg-accent-500 text-background-50" : "text-foreground-200 hover:bg-foreground-800/60"
            }`}
            aria-pressed={syncState.enabled}
          >
            <i className="ri-link" /> {t("workspace.viewer.sync")}
          </button>

          {syncOpen && (
            <div className="absolute right-0 top-8 z-30 w-64 rounded-md border border-foreground-800 bg-foreground-900 p-2.5">
              <label className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-foreground-100">
                  {t("workspace.viewer.syncLabel")}
                </span>
                <input
                  type="checkbox"
                  checked={syncState.enabled}
                  onChange={(e) => onToggleSync(e.target.checked)}
                  className="h-3.5 w-3.5 accent-accent-500"
                />
              </label>
              <p className="mt-1 text-[10px] leading-relaxed text-foreground-400">
                {t("workspace.viewer.syncNote")}
              </p>
              <div className="mt-2 space-y-1">
                {VIEWPORT_SYNC_AXES.map((axis) => {
                  const checked = syncState.axes.includes(axis.key);
                  return (
                    <label
                      key={axis.key}
                      className={`flex items-center gap-2 rounded px-1.5 py-1 text-[11px] ${
                        axis.ready ? "text-foreground-200" : "cursor-not-allowed text-foreground-600"
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={!axis.ready}
                        checked={checked}
                        onChange={() => onToggleSyncAxis(axis.key)}
                        className="h-3.5 w-3.5 accent-accent-500 disabled:opacity-40"
                      />
                      <i className={`${axis.icon}`} />
                      {t(axis.label)}
                      {!axis.ready && (
                        <span className="ml-auto text-[9px] uppercase">{t("workspace.viewer.comingSoon")}</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {onCompareOdOs && (
          <button
            type="button"
            onClick={onCompareOdOs}
            disabled={!canCompareOdOs}
            title={canCompareOdOs ? t("workspace.viewer.compareOdOs") : t("workspace.viewer.compareOdOsUnavailable")}
            className="flex h-6 items-center gap-1 whitespace-nowrap rounded-md border border-foreground-800 px-1.5 text-[11px] font-medium text-foreground-200 hover:bg-foreground-800/60 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <i className="ri-eye-line" /> OD / OS
          </button>
        )}
        {onOpenCompare && (
          <button
            type="button"
            onClick={onOpenCompare}
            disabled={compareCount < 2}
            title={compareCount < 2 ? t("workspace.viewer.selectToCompare") : t("workspace.viewer.openCompare")}
            className="flex h-6 items-center gap-1 whitespace-nowrap rounded-md bg-accent-500 px-2 text-[11px] font-semibold text-background-50 hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <i className="ri-checkbox-multiple-line" /> {t("workspace.viewer.compareBtn")}
            {compareCount > 0 ? ` (${compareCount})` : ""}
          </button>
        )}
        <button
          type="button"
          onClick={onFullscreen}
          className="flex h-6 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[11px] font-medium text-foreground-200 hover:bg-foreground-800/60"
          title={t("workspace.viewer.fullscreen")}
        >
          <i className="ri-fullscreen-line" />
        </button>
      </div>
    </div>
  );
}