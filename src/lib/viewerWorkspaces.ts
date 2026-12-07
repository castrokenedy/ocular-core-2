import type {
  ClinicalWorkspaceSection,
  RetiSyncModeMeta,
  ViewportLayout,
  ViewportSyncAxis,
} from "@/types/imaging";

// ─────────────────────────────────────────────────────────────
// Workspaces clínicos da sidebar esquerda.
// Os `label` abaixo são CHAVES i18n (traduzidas na renderização).
// IMPORTANTE: apenas o que realmente existe está como `ready: true`.
// Tudo o que ainda não foi implementado aparece como "Coming soon".
// Nunca fingir que uma análise clínica existe.
// ─────────────────────────────────────────────────────────────

export const CLINICAL_WORKSPACES: ClinicalWorkspaceSection[] = [
  {
    key: "general",
    label: "workspace.section.general",
    icon: "ri-layout-grid-line",
    items: [
      { key: "document-viewer", label: "workspace.item.documentViewer", icon: "ri-file-text-line", ready: false },
      { key: "imaging-viewer", label: "workspace.item.imagingViewer", icon: "ri-image-2-line", ready: true },
      { key: "compare", label: "workspace.item.compare", icon: "ri-layout-column-line", ready: true },
    ],
  },
  {
    key: "retina",
    label: "workspace.section.retina",
    icon: "ri-eye-line",
    items: [
      { key: "oct-viewer", label: "workspace.item.octViewer", icon: "ri-scan-2-line", ready: false },
      { key: "macular-analysis", label: "workspace.item.macularAnalysis", icon: "ri-focus-2-line", ready: false },
      { key: "change-analysis", label: "workspace.item.changeAnalysis", icon: "ri-line-chart-line", ready: false },
      { key: "raster-scans", label: "workspace.item.rasterScans", icon: "ri-grid-fill", ready: false },
      { key: "angiography", label: "workspace.item.angiography", icon: "ri-drop-line", ready: false },
      { key: "retisync", label: "workspace.item.retisync", icon: "ri-time-line", ready: false },
    ],
  },
  {
    key: "glaucoma",
    label: "workspace.section.glaucoma",
    icon: "ri-eye-off-line",
    items: [
      { key: "optic-nerve", label: "workspace.item.opticNerve", icon: "ri-eye-line", ready: false },
      { key: "rnfl", label: "workspace.item.rnfl", icon: "ri-stack-line", ready: false },
      { key: "visual-field", label: "workspace.item.visualField", icon: "ri-focus-3-line", ready: false },
      { key: "structure-function", label: "workspace.item.structureFunction", icon: "ri-node-tree", ready: false },
      { key: "progression-g", label: "workspace.item.progression", icon: "ri-line-chart-line", ready: false },
    ],
  },
  {
    key: "cornea",
    label: "workspace.section.cornea",
    icon: "ri-landscape-line",
    items: [
      { key: "topography", label: "workspace.item.topography", icon: "ri-landscape-line", ready: false },
      { key: "tomography", label: "workspace.item.tomography", icon: "ri-stack-line", ready: false },
      { key: "pachymetry", label: "workspace.item.pachymetry", icon: "ri-ruler-2-line", ready: false },
      { key: "progression-c", label: "workspace.item.progression", icon: "ri-line-chart-line", ready: false },
    ],
  },
  {
    key: "anterior",
    label: "workspace.section.anterior",
    icon: "ri-camera-lens-line",
    items: [
      { key: "biometry", label: "workspace.item.biometry", icon: "ri-ruler-line", ready: false },
      { key: "anterior-imaging", label: "workspace.item.anteriorImaging", icon: "ri-camera-lens-line", ready: false },
    ],
  },
  {
    key: "documents",
    label: "workspace.section.documents",
    icon: "ri-folder-3-line",
    items: [
      { key: "reports", label: "workspace.item.reports", icon: "ri-file-text-line", ready: true, route: "/reports" },
      { key: "pdfs", label: "workspace.item.pdfs", icon: "ri-file-pdf-2-line", ready: false },
      { key: "attachments", label: "workspace.item.attachments", icon: "ri-attachment-2", ready: false },
    ],
  },
];

/** Chave i18n do rótulo "em breve" (resolvida na renderização). */
export const COMING_SOON_LABEL = "workspace.viewer.comingSoon";

// ─────────────────────────────────────────────────────────────
// Layouts de viewport
// ─────────────────────────────────────────────────────────────

export interface ViewerLayoutOption {
  key: ViewportLayout;
  label: string;
  count: number;
  icon: string;
}

export const VIEWER_LAYOUTS: ViewerLayoutOption[] = [
  { key: "1x1", label: "1 × 1", count: 1, icon: "ri-square-line" },
  { key: "1x2", label: "1 × 2", count: 2, icon: "ri-layout-column-line" },
  { key: "2x1", label: "2 × 1", count: 2, icon: "ri-layout-row-line" },
  { key: "2x2", label: "2 × 2", count: 4, icon: "ri-layout-grid-line" },
  { key: "3x1", label: "3 × 1", count: 3, icon: "ri-layout-3-line" },
];

export function layoutViewportCount(layout: ViewportLayout): number {
  return VIEWER_LAYOUTS.find((l) => l.key === layout)?.count ?? 1;
}

export function layoutGridClass(layout: ViewportLayout): string {
  switch (layout) {
    case "1x2":
      return "grid-cols-1 lg:grid-cols-2";
    case "2x1":
      return "grid-cols-1 lg:grid-cols-2 grid-rows-2";
    case "2x2":
      return "grid-cols-1 sm:grid-cols-2";
    case "3x1":
      return "grid-cols-1 md:grid-cols-3";
    default:
      return "grid-cols-1";
  }
}

// ─────────────────────────────────────────────────────────────
// VIEWPORT SYNCHRONIZATION (somente UI nesta sprint)
// Distinto de ANATOMICAL REGISTRATION (responsabilidade futura do RetiSync).
// ─────────────────────────────────────────────────────────────

export interface SyncAxisOption {
  key: ViewportSyncAxis;
  label: string;
  icon: string;
  ready: boolean;
}

export const VIEWPORT_SYNC_AXES: SyncAxisOption[] = [
  { key: "zoom", label: "workspace.sync.zoom", icon: "ri-zoom-in-line", ready: true },
  { key: "pan", label: "workspace.sync.pan", icon: "ri-drag-move-line", ready: true },
  { key: "frame", label: "workspace.sync.frame", icon: "ri-film-line", ready: false },
  { key: "slice", label: "workspace.sync.slice", icon: "ri-stack-line", ready: false },
  { key: "crosshair", label: "workspace.sync.crosshair", icon: "ri-crosshair-2-line", ready: false },
];

/** Chave i18n do aviso de sincronização (resolvida na renderização). */
export const SYNC_DISCLAIMER = "workspace.viewer.syncNote";

// ─────────────────────────────────────────────────────────────
// RetiSync — modos preparados dentro do Compare Workspace
// ─────────────────────────────────────────────────────────────

export const RETISYNC_MODES: RetiSyncModeMeta[] = [
  {
    key: "side-by-side",
    label: "workspace.retisync.mode.sideBySide",
    icon: "ri-layout-column-line",
    ready: true,
    description: "workspace.retisync.modeDesc.sideBySide",
  },
  {
    key: "overlay",
    label: "workspace.retisync.mode.overlay",
    icon: "ri-stack-line",
    ready: false,
    description: "workspace.retisync.modeDesc.overlay",
  },
  {
    key: "flicker",
    label: "workspace.retisync.mode.flicker",
    icon: "ri-flashlight-line",
    ready: false,
    description: "workspace.retisync.modeDesc.flicker",
  },
  {
    key: "difference",
    label: "workspace.retisync.mode.difference",
    icon: "ri-contrast-line",
    ready: false,
    description: "workspace.retisync.modeDesc.difference",
  },
  {
    key: "smart-alignment",
    label: "workspace.retisync.mode.smartAlignment",
    icon: "ri-magic-line",
    ready: false,
    description: "workspace.retisync.modeDesc.smartAlignment",
  },
  {
    key: "roi-tracking",
    label: "workspace.retisync.mode.roiTracking",
    icon: "ri-focus-2-line",
    ready: false,
    description: "workspace.retisync.modeDesc.roiTracking",
  },
];

/** Chave i18n do aviso do RetiSync (resolvida na renderização). */
export const RETISYNC_DISCLAIMER = "workspace.retisync.disclaimer";

// Ferramentas do viewer: reais vs. preparadas (disabled).
// Os `label` são CHAVES i18n (traduzidas na renderização).
export interface ViewerTool {
  key: string;
  icon: string;
  label: string;
  ready: boolean;
}

export const VIEWER_TOOLS: ViewerTool[] = [
  { key: "pan", icon: "ri-drag-move-line", label: "workspace.viewer.pan", ready: true },
  { key: "fit", icon: "ri-fullscreen-line", label: "workspace.viewer.fit", ready: true },
  { key: "actual", icon: "ri-aspect-ratio-line", label: "workspace.viewer.actual", ready: true },
  { key: "brightness", icon: "ri-contrast-2-line", label: "workspace.tool.brightness", ready: false },
  { key: "measure", icon: "ri-ruler-line", label: "workspace.tool.measure", ready: false },
  { key: "annotation", icon: "ri-edit-2-line", label: "workspace.tool.annotation", ready: false },
];