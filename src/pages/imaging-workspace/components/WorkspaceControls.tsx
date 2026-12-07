import { useTranslation } from "react-i18next";

interface WorkspaceControlsProps {
  workspacesCollapsed: boolean;
  studiesVisible: boolean;
  timelineCollapsed: boolean;
  focusMode: boolean;
  onToggleWorkspaces: () => void;
  onToggleStudies: () => void;
  onToggleTimeline: () => void;
  onToggleFocus: () => void;
}

const baseBtn =
  "flex h-7 w-7 items-center justify-center rounded-md border text-[13px] transition-colors";

/**
 * Controles discretos de layout do Clinical Imaging Workspace.
 * Ícones com tooltip — não competem visualmente com a imagem clínica.
 * Em Focus Mode apenas o botão "Sair do foco" permanece.
 */
export default function WorkspaceControls({
  workspacesCollapsed,
  studiesVisible,
  timelineCollapsed,
  focusMode,
  onToggleWorkspaces,
  onToggleStudies,
  onToggleTimeline,
  onToggleFocus,
}: WorkspaceControlsProps) {
  const { t } = useTranslation();
  if (focusMode) {
    return (
      <button
        type="button"
        onClick={onToggleFocus}
        title={t("workspace.controls.exitFocusTitle")}
        className="flex h-7 items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-300 bg-primary-50 px-2.5 text-[11px] font-semibold text-primary-700 transition-colors hover:bg-primary-100"
      >
        <i className="ri-fullscreen-exit-line" /> {t("workspace.controls.exitFocus")}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onToggleWorkspaces}
        title={workspacesCollapsed ? t("workspace.controls.showWorkspaces") : t("workspace.controls.hideWorkspaces")}
        aria-pressed={!workspacesCollapsed}
        className={`${baseBtn} ${
          workspacesCollapsed
            ? "border-background-200 text-foreground-500 hover:bg-background-100"
            : "border-primary-200 bg-primary-50 text-primary-700"
        }`}
      >
        <i className="ri-layout-left-line" />
      </button>
      <button
        type="button"
        onClick={onToggleStudies}
        title={studiesVisible ? t("workspace.controls.hideStudies") : t("workspace.controls.showStudies")}
        aria-pressed={studiesVisible}
        className={`${baseBtn} ${
          studiesVisible
            ? "border-primary-200 bg-primary-50 text-primary-700"
            : "border-background-200 text-foreground-500 hover:bg-background-100"
        }`}
      >
        <i className="ri-layout-column-line" />
      </button>
      <button
        type="button"
        onClick={onToggleTimeline}
        title={timelineCollapsed ? t("workspace.controls.showTimeline") : t("workspace.controls.hideTimeline")}
        aria-pressed={!timelineCollapsed}
        className={`${baseBtn} ${
          timelineCollapsed
            ? "border-background-200 text-foreground-500 hover:bg-background-100"
            : "border-primary-200 bg-primary-50 text-primary-700"
        }`}
      >
        <i className="ri-time-line" />
      </button>
      <button
        type="button"
        onClick={onToggleFocus}
        title={t("workspace.controls.focus")}
        className={`${baseBtn} border-background-200 text-foreground-500 hover:bg-background-100`}
      >
        <i className="ri-fullscreen-line" />
      </button>
    </div>
  );
}