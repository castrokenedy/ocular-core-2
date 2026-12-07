import i18n from "@/i18n";
import type { StatusTone } from "@/lib/clinicalStatus";
import type {
  ConnectorStatus,
  IngestionStatus,
  ProcessingJobStatus,
} from "@/types/connector";

interface StatusMeta {
  label: string;
  tone: StatusTone;
  icon: string;
}

// Configuração centralizada dos estados do pipeline de integração.
// Os rótulos são resolvidos via i18n no momento do uso (nunca fixos no dado).

function tr(key: string, options?: Record<string, unknown>): string {
  return i18n.t(key, options);
}

const CONNECTOR_STATUS: Record<ConnectorStatus, { key: string; tone: StatusTone; icon: string }> = {
  registered: { key: "connector.status.registered", tone: "secondary", icon: "ri-file-add-line" },
  online: { key: "connector.status.online", tone: "success", icon: "ri-wifi-line" },
  offline: { key: "connector.status.offline", tone: "neutral", icon: "ri-wifi-off-line" },
  degraded: { key: "connector.status.degraded", tone: "warning", icon: "ri-signal-tower-line" },
  revoked: { key: "connector.status.revoked", tone: "danger", icon: "ri-forbid-2-line" },
  unknown: { key: "connector.status.unknown", tone: "neutral", icon: "ri-question-line" },
};

export function connectorStatusMeta(status: string | null | undefined): StatusMeta {
  const meta = CONNECTOR_STATUS[(status as ConnectorStatus) ?? "unknown"] ?? CONNECTOR_STATUS.unknown;
  return { label: tr(meta.key), tone: meta.tone, icon: meta.icon };
}

/**
 * Saúde real do conector baseada no último heartbeat (last_seen_at).
 * Sem heartbeat não inventamos "Online" — mostramos que nunca comunicou.
 */
export function connectorHealth(connector: {
  status?: string | null;
  last_seen_at?: string | null;
}): StatusMeta {
  if (connector.status === "revoked") {
    return { label: tr("connector.status.revoked"), tone: "danger", icon: "ri-forbid-2-line" };
  }
  if (!connector.last_seen_at) {
    return { label: tr("connector.health.never"), tone: "neutral", icon: "ri-wifi-off-line" };
  }
  const seen = new Date(connector.last_seen_at).getTime();
  if (Number.isNaN(seen)) {
    return { label: tr("connector.health.noComm"), tone: "neutral", icon: "ri-wifi-off-line" };
  }
  const minutes = (Date.now() - seen) / 60000;
  if (minutes < 3) {
    return { label: tr("connector.health.onlineNow"), tone: "success", icon: "ri-wifi-line" };
  }
  if (minutes < 60) {
    return {
      label: tr("connector.health.actMin", { min: Math.round(minutes) }),
      tone: "success",
      icon: "ri-wifi-line",
    };
  }
  if (minutes < 60 * 24) {
    return {
      label: tr("connector.health.seenHours", { h: Math.round(minutes / 60) }),
      tone: "warning",
      icon: "ri-time-line",
    };
  }
  return { label: tr("connector.health.noComm"), tone: "danger", icon: "ri-wifi-off-line" };
}

const INGESTION_STATUS: Record<IngestionStatus, { key: string; tone: StatusTone; icon: string }> = {
  created: { key: "ingestion.status.created", tone: "secondary", icon: "ri-file-add-line" },
  receiving: { key: "ingestion.status.receiving", tone: "secondary", icon: "ri-download-cloud-2-line" },
  validating: { key: "ingestion.status.validating", tone: "secondary", icon: "ri-shield-check-line" },
  matching: { key: "ingestion.status.matching", tone: "warning", icon: "ri-search-eye-line" },
  processing: { key: "ingestion.status.processing", tone: "secondary", icon: "ri-loader-4-line" },
  ready: { key: "ingestion.status.ready", tone: "primary", icon: "ri-checkbox-circle-line" },
  unmatched: { key: "ingestion.status.unmatched", tone: "warning", icon: "ri-user-unfollow-line" },
  error: { key: "ingestion.status.error", tone: "danger", icon: "ri-error-warning-line" },
  completed: { key: "ingestion.status.completed", tone: "success", icon: "ri-check-double-line" },
  duplicate: { key: "ingestion.status.duplicate", tone: "neutral", icon: "ri-file-copy-line" },
};

export function ingestionStatusMeta(status: string | null | undefined): StatusMeta {
  const meta =
    INGESTION_STATUS[(status as IngestionStatus) ?? "created"] ?? INGESTION_STATUS.created;
  return { label: tr(meta.key), tone: meta.tone, icon: meta.icon };
}

// Pipeline de ingestão assíncrona documentado (preparação para o Ocular Gateway).
export const INGESTION_PIPELINE: Array<{ key: IngestionStatus; labelKey: string; icon: string }> = [
  { key: "created", labelKey: "ingestion.pipeline.created", icon: "ri-file-add-line" },
  { key: "receiving", labelKey: "ingestion.pipeline.receiving", icon: "ri-download-cloud-2-line" },
  { key: "validating", labelKey: "ingestion.pipeline.validating", icon: "ri-shield-check-line" },
  { key: "matching", labelKey: "ingestion.pipeline.matching", icon: "ri-search-eye-line" },
  { key: "processing", labelKey: "ingestion.pipeline.processing", icon: "ri-loader-4-line" },
  { key: "ready", labelKey: "ingestion.pipeline.ready", icon: "ri-checkbox-circle-line" },
];

const PROCESSING_JOB_STATUS: Record<ProcessingJobStatus, { key: string; tone: StatusTone; icon: string }> = {
  queued: { key: "job.status.queued", tone: "secondary", icon: "ri-stack-line" },
  running: { key: "job.status.running", tone: "primary", icon: "ri-loader-4-line" },
  retrying: { key: "job.status.retrying", tone: "warning", icon: "ri-restart-line" },
  succeeded: { key: "job.status.succeeded", tone: "success", icon: "ri-check-double-line" },
  failed: { key: "job.status.failed", tone: "danger", icon: "ri-error-warning-line" },
  cancelled: { key: "job.status.cancelled", tone: "neutral", icon: "ri-close-circle-line" },
};

export function jobStatusMeta(status: string | null | undefined): StatusMeta {
  const meta =
    PROCESSING_JOB_STATUS[(status as ProcessingJobStatus) ?? "queued"] ?? PROCESSING_JOB_STATUS.queued;
  return { label: tr(meta.key), tone: meta.tone, icon: meta.icon };
}

const CREDENTIAL_STATUS: Record<string, { key: string; tone: StatusTone; icon: string }> = {
  active: { key: "credential.status.active", tone: "success", icon: "ri-key-2-line" },
  revoked: { key: "credential.status.revoked", tone: "danger", icon: "ri-forbid-2-line" },
};

export function credentialStatusMeta(status: string | null | undefined): StatusMeta {
  const meta = CREDENTIAL_STATUS[status ?? "active"] ?? CREDENTIAL_STATUS.active;
  return { label: tr(meta.key), tone: meta.tone, icon: meta.icon };
}

// Tipos de job de processamento assíncrono previstos na arquitetura.
export const PROCESSING_JOB_TYPES = [
  "thumbnail.generate",
  "preview.generate",
  "study.normalize",
  "patient.match",
  "ai.enqueue",
  "retisync.enqueue",
  "study.finalize",
] as const;

export function jobTypeLabel(type: string | null | undefined): string {
  if (!type) return "—";
  const key = `jobType.${type}`;
  const value = tr(key);
  return value === key ? type : value;
}