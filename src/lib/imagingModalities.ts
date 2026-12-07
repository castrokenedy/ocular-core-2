import i18n from "@/i18n";
import type { StatusTone } from "@/lib/clinicalStatus";
import type {
  ClinicalModality,
  Laterality,
  ProcessingStatus,
  TimelineCellStatus,
} from "@/types/imaging";

// ─────────────────────────────────────────────────────────────
// Modalidades clínicas (conceito clínico, nunca fabricante)
// ─────────────────────────────────────────────────────────────

/** Ordem canônica de exibição na timeline e nos filtros. */
export const CLINICAL_MODALITY_ORDER: ClinicalModality[] = [
  "OCT",
  "FUNDUS",
  "VISUAL_FIELD",
  "TOPOGRAPHY",
  "TOMOGRAPHY",
  "ANGIOGRAPHY",
  "BIOMETRY",
  "DOCUMENT",
  "UNKNOWN",
];

interface ModalityMeta {
  label: string;
  short: string;
  icon: string;
}

const MODALITY_META: Record<ClinicalModality, { short: string; icon: string }> = {
  OCT: { short: "OCT", icon: "ri-scan-2-line" },
  FUNDUS: { short: "FUNDUS", icon: "ri-eye-2-line" },
  VISUAL_FIELD: { short: "VF", icon: "ri-focus-3-line" },
  TOPOGRAPHY: { short: "TOPO", icon: "ri-landscape-line" },
  TOMOGRAPHY: { short: "TOMO", icon: "ri-stack-line" },
  ANGIOGRAPHY: { short: "ANGIO", icon: "ri-drop-line" },
  BIOMETRY: { short: "BIO", icon: "ri-ruler-2-line" },
  DOCUMENT: { short: "DOC", icon: "ri-file-text-line" },
  UNKNOWN: { short: "?", icon: "ri-question-line" },
};

export function modalityMeta(m: ClinicalModality | null | undefined): ModalityMeta {
  if (!m || !MODALITY_META[m]) return { label: "—", short: "—", icon: "ri-question-line" };
  return { label: i18n.t(`modality.${m}`), short: MODALITY_META[m].short, icon: MODALITY_META[m].icon };
}

// Normalização de strings DICOM/tipo de exame -> modalidade clínica.
// Conservadora: quando não há certeza, retorna null (a UI assume "não informada").
const MODALITY_PATTERNS: Array<{ match: RegExp; modality: ClinicalModality }> = [
  { match: /angio/i, modality: "ANGIOGRAPHY" },
  { match: /campo|campimetr|perimetr|visual\s*field|visual_field|\bvf\b/i, modality: "VISUAL_FIELD" },
  { match: /oct/i, modality: "OCT" },
  { match: /topo/i, modality: "TOPOGRAPHY" },
  { match: /tomo|paqui|pachy|pentacam/i, modality: "TOMOGRAPHY" },
  { match: /biometr/i, modality: "BIOMETRY" },
  { match: /retinog|fundus|fundo|retina|color|cfp/i, modality: "FUNDUS" },
  { match: /doc|laudo|report|pdf/i, modality: "DOCUMENT" },
];

export function normalizeModality(value: string | null | undefined): ClinicalModality | null {
  if (!value) return null;
  const raw = value.trim();
  if (!raw) return null;
  if (MODALITY_META[raw as ClinicalModality]) return raw as ClinicalModality;
  const found = MODALITY_PATTERNS.find((p) => p.match.test(raw));
  return found?.modality ?? null;
}

// ─────────────────────────────────────────────────────────────
// Lateralidade — nunca inferir quando não informada
// ─────────────────────────────────────────────────────────────

export const LATERALITY_OPTIONS: Laterality[] = ["OD", "OS", "OU", "NA"];

export function parseLaterality(value: string | null | undefined): Laterality {
  const v = (value ?? "").trim().toUpperCase();
  if (v === "OD" || v === "OS" || v === "OU") return v;
  return "NA";
}

export function lateralityLabel(l: Laterality | null | undefined): string {
  const key = l === "OD" || l === "OS" || l === "OU" ? `laterality.long.${l}` : "laterality.long.NA";
  return i18n.t(key);
}

export function lateralityShort(l: Laterality | null | undefined): string {
  return l && l !== "NA" ? l : "—";
}

// ─────────────────────────────────────────────────────────────
// Status de processamento (vindo do futuro Processing Worker)
// ─────────────────────────────────────────────────────────────

interface ProcessingMeta {
  label: string;
  tone: StatusTone;
  icon: string;
  description: string;
}

const PROCESSING_STATUS_META: Record<ProcessingStatus, { key: string; tone: StatusTone; icon: string }> = {
  RECEIVED: { key: "imaging.processing.received", tone: "secondary", icon: "ri-inbox-2-line" },
  STORED: { key: "imaging.processing.stored", tone: "secondary", icon: "ri-hard-drive-2-line" },
  PROCESSING: { key: "imaging.processing.processing", tone: "secondary", icon: "ri-loader-4-line" },
  READY: { key: "imaging.processing.ready", tone: "primary", icon: "ri-checkbox-circle-line" },
  WARNING: { key: "imaging.processing.warning", tone: "warning", icon: "ri-alert-line" },
  FAILED: { key: "imaging.processing.failed", tone: "danger", icon: "ri-close-circle-line" },
  UNSUPPORTED: { key: "imaging.processing.unsupported", tone: "neutral", icon: "ri-file-unknow-line" },
};

export function processingStatusMeta(status: string | null | undefined): ProcessingMeta {
  const meta = PROCESSING_STATUS_META[status as ProcessingStatus] ?? PROCESSING_STATUS_META.RECEIVED;
  return {
    label: i18n.t(meta.key),
    tone: meta.tone,
    icon: meta.icon,
    description: i18n.t(`${meta.key}.desc` as never, { defaultValue: "" }) as string,
  };
}

// ─────────────────────────────────────────────────────────────
// Estados visuais da célula da timeline
// Não depender apenas de cor: cada estado tem forma/ícone distinto.
// ─────────────────────────────────────────────────────────────

interface TimelineCellMeta {
  label: string;
  labelKey: string;
  icon: string;
  /** Forma do marcador — ajuda a não depender só de cor. */
  shape: "solid" | "selected" | "processing" | "warning" | "dash";
  /** Classes do marcador (tokens de tema). */
  markerClass: string;
  /** Classes do rótulo/ícone. */
  textClass: string;
}

const TIMELINE_CELL_META: Record<TimelineCellStatus, Omit<TimelineCellMeta, "label">> = {
  available: {
    labelKey: "timeline.cell.available",
    icon: "ri-checkbox-blank-circle-fill",
    shape: "solid",
    markerClass: "bg-primary-500",
    textClass: "text-primary-600",
  },
  selected: {
    labelKey: "timeline.cell.selected",
    icon: "ri-record-circle-line",
    shape: "selected",
    markerClass: "bg-primary-500 ring-2 ring-accent-400",
    textClass: "text-accent-600",
  },
  processing: {
    labelKey: "timeline.cell.processing",
    icon: "ri-loader-4-line",
    shape: "processing",
    markerClass: "border border-secondary-400 bg-secondary-100",
    textClass: "text-secondary-600",
  },
  warning: {
    labelKey: "timeline.cell.warning",
    icon: "ri-alert-line",
    shape: "warning",
    markerClass: "bg-amber-500",
    textClass: "text-amber-600",
  },
  unavailable: {
    labelKey: "timeline.cell.unavailable",
    icon: "ri-subtract-line",
    shape: "dash",
    markerClass: "bg-background-300",
    textClass: "text-foreground-400",
  },
};

export function timelineCellMeta(status: TimelineCellStatus | null | undefined): TimelineCellMeta {
  const meta = TIMELINE_CELL_META[status ?? "unavailable"];
  return { ...meta, label: i18n.t(meta.labelKey) };
}

/** Converte o status de um estudo de imagem no estado visual da timeline. */
export function studyStatusToCellStatus(status: string | null | undefined): TimelineCellStatus {
  switch (status) {
    case "error":
    case "unmatched":
      return "warning";
    case "received":
    case "matching":
    case "processing":
      return "processing";
    case "ready":
    case "matched":
      return "available";
    case "archived":
      return "unavailable";
    default:
      return "available";
  }
}

/** Converte o status de um exame clínico no estado visual da timeline. */
export function examStatusToCellStatus(status: string | null | undefined): TimelineCellStatus {
  switch (status) {
    case "cancelled":
    case "error":
      return "warning";
    case "scheduled":
      return "unavailable";
    case "received":
    case "processing":
      return "processing";
    case "ready":
    case "reported":
    case "signed":
      return "available";
    default:
      return "available";
  }
}

/**
 * Converte o ProcessingStatus do Viewer API no estado visual da célula.
 * §3 (contrato): status agregado PROCESSING / READY / WARNING / FAILED / UNSUPPORTED.
 */
export function processingStatusToCellStatus(
  status: ProcessingStatus | string | null | undefined
): TimelineCellStatus {
  switch (status) {
    case "PROCESSING":
    case "RECEIVED":
    case "STORED":
      return "processing";
    case "READY":
      return "available";
    case "WARNING":
      return "warning";
    case "FAILED":
      return "warning";
    case "UNSUPPORTED":
      return "unavailable";
    default:
      return "unavailable";
  }
}

const CELL_PRIORITY: Record<TimelineCellStatus, number> = {
  warning: 4,
  processing: 3,
  selected: 2,
  available: 1,
  unavailable: 0,
};

/** Mescla dois estados preservando o mais relevante clinicamente. */
export function worstCellStatus(
  a: TimelineCellStatus | undefined,
  b: TimelineCellStatus
): TimelineCellStatus {
  if (!a) return b;
  return CELL_PRIORITY[b] > CELL_PRIORITY[a] ? b : a;
}

/** Mescla lateralidades: OD + OS -> OU, preservando "não informada". */
export function mergeLaterality(a: Laterality, b: Laterality): Laterality {
  if (a === b) return a;
  if (a === "NA") return b;
  if (b === "NA") return a;
  if ((a === "OD" && b === "OS") || (a === "OS" && b === "OD")) return "OU";
  if (a === "OU" || b === "OU") return "OU";
  return a;
}