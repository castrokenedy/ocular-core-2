import i18n from "@/i18n";
import type { ImagingSource, ImagingStatus, DerivativeType, IngestionStatus } from "@/types/imaging";
import type { StatusTone } from "@/lib/clinicalStatus";

interface StatusMeta {
  label: string;
  tone: StatusTone;
  icon: string;
}

// Configuração centralizada dos estados de imagem. Os rótulos são resolvidos
// via i18n no momento do uso (nunca fixos no dado).
const IMAGING_STATUS: Record<ImagingStatus, { key: string; tone: StatusTone; icon: string }> = {
  received: { key: "imaging.status.received", tone: "secondary", icon: "ri-inbox-2-line" },
  matching: { key: "imaging.status.matching", tone: "warning", icon: "ri-search-eye-line" },
  matched: { key: "imaging.status.matched", tone: "primary", icon: "ri-user-follow-line" },
  processing: { key: "imaging.status.processing", tone: "secondary", icon: "ri-loader-4-line" },
  ready: { key: "imaging.status.ready", tone: "primary", icon: "ri-checkbox-circle-line" },
  unmatched: { key: "imaging.status.unmatched", tone: "warning", icon: "ri-user-unfollow-line" },
  error: { key: "imaging.status.error", tone: "danger", icon: "ri-error-warning-line" },
  archived: { key: "imaging.status.archived", tone: "neutral", icon: "ri-archive-line" },
};

export function imagingStatusMeta(status: string | null | undefined): StatusMeta {
  const meta = IMAGING_STATUS[(status as ImagingStatus) ?? "received"] ?? IMAGING_STATUS.received;
  return { label: i18n.t(meta.key), tone: meta.tone, icon: meta.icon };
}

export const IMAGING_SOURCE_LABELS: Record<ImagingSource, string> = {
  manual: "imaging.source.manual",
  upload: "imaging.source.upload",
  dicom: "imaging.source.dicom",
  dicomweb: "imaging.source.dicomweb",
  connector: "imaging.source.connector",
  api: "imaging.source.api",
};

export function imagingSourceLabel(source: string | null | undefined): string {
  const key = IMAGING_SOURCE_LABELS[(source as ImagingSource) ?? "upload"];
  if (!key) return source ?? "—";
  return i18n.t(key);
}

export const DERIVATIVE_TYPE_LABELS: Record<DerivativeType, string> = {
  thumbnail: "derivative.thumbnail",
  preview: "derivative.preview",
  viewer: "derivative.viewer",
  ai: "derivative.ai",
  retisync: "derivative.retisync",
  other: "derivative.other",
};

export function derivativeTypeLabel(type: string | null | undefined): string {
  const key = DERIVATIVE_TYPE_LABELS[(type as DerivativeType) ?? "other"];
  if (!key) return type ?? "—";
  const value = i18n.t(key);
  return value === key ? (type ?? "—") : (value as string);
}

// Pipeline de ingestão documentado (preparação para o Ocular Gateway).
// Os `labelKey` são CHAVES i18n resolvidas na renderização.
export const INGESTION_PIPELINE: Array<{ key: IngestionStatus; labelKey: string; icon: string }> = [
  { key: "received", labelKey: "ingestion.pipeline.received", icon: "ri-inbox-2-line" },
  { key: "validating", labelKey: "ingestion.pipeline.validating", icon: "ri-shield-check-line" },
  { key: "matching", labelKey: "ingestion.pipeline.matching", icon: "ri-search-eye-line" },
  { key: "processing", labelKey: "ingestion.pipeline.processing", icon: "ri-loader-4-line" },
  { key: "ready", labelKey: "ingestion.pipeline.ready", icon: "ri-checkbox-circle-line" },
];

// Integração de equipamentos (Device Integration Center).
// Os valores são CHAVES i18n resolvidas por `deviceIntegrationLabel`.
export const DEVICE_INTEGRATION_TYPES = [
  "manual",
  "dicom",
  "dicomweb",
  "connector",
  "api",
  "folder",
] as const;

export const DEVICE_INTEGRATION_LABELS: Record<string, string> = {
  manual: "device.integration.manual",
  dicom: "device.integration.dicom",
  dicomweb: "device.integration.dicomweb",
  connector: "device.integration.connector",
  api: "device.integration.api",
  folder: "device.integration.folder",
};

/** Chaves de integração suportadas (para listagens). */
export function deviceIntegrationKeys(): string[] {
  return Object.keys(DEVICE_INTEGRATION_LABELS);
}

export function deviceIntegrationLabel(value: string | null | undefined): string {
  if (!value) return i18n.t("device.integration.none") as string;
  const key = DEVICE_INTEGRATION_LABELS[value];
  if (!key) return value;
  const translated = i18n.t(key);
  return translated === key ? value : (translated as string);
}

/**
 * Sem heartbeat real de equipamento, o Ocular NÃO pode afirmar "Online".
 * Exibimos "Status não monitorado" em vez de inventar conectividade.
 */
export function deviceMonitoringLabel(): string {
  return i18n.t("device.integration.notMonitored") as string;
}