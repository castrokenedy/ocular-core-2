import i18n from "@/i18n";
import type { ExamStatus, ReportStatus } from "@/types/clinical";

export type StatusTone =
  | "primary"
  | "accent"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

interface StatusMeta {
  label: string;
  tone: StatusTone;
  icon: string;
}

// Configuração centralizada dos estados. Os rótulos são resolvidos via i18n no
// momento do uso (nunca fixos no dado), garantindo interface em PT e EN.
const EXAM_STATUS_META: Record<ExamStatus, { key: string; tone: StatusTone; icon: string }> = {
  scheduled: { key: "examStatus.scheduled", tone: "neutral", icon: "ri-calendar-line" },
  received: { key: "examStatus.received", tone: "secondary", icon: "ri-inbox-2-line" },
  processing: { key: "examStatus.processing", tone: "secondary", icon: "ri-loader-4-line" },
  ready: { key: "examStatus.ready", tone: "primary", icon: "ri-checkbox-circle-line" },
  reported: { key: "examStatus.reported", tone: "accent", icon: "ri-file-text-line" },
  signed: { key: "examStatus.signed", tone: "success", icon: "ri-shield-check-line" },
  cancelled: { key: "examStatus.cancelled", tone: "danger", icon: "ri-close-circle-line" },
  error: { key: "examStatus.error", tone: "danger", icon: "ri-error-warning-line" },
};

export function examStatusMeta(status: string | null | undefined): StatusMeta {
  const meta = EXAM_STATUS_META[(status as ExamStatus) ?? "ready"] ?? {
    key: "",
    tone: "neutral" as StatusTone,
    icon: "ri-question-line",
  };
  return {
    label: meta.key ? (i18n.t(meta.key) as string) : status || "—",
    tone: meta.tone,
    icon: meta.icon,
  };
}

// Status do laudo — reaproveita as chaves já existentes de `reports.status.*`.
const REPORT_STATUS_META: Record<ReportStatus, { key: string; tone: StatusTone; icon: string }> = {
  draft: { key: "reports.status.draft", tone: "secondary", icon: "ri-draft-line" },
  review: { key: "reports.status.review", tone: "warning", icon: "ri-eye-line" },
  signed: { key: "reports.status.signed", tone: "success", icon: "ri-shield-check-line" },
};

export function reportStatusMeta(status: string | null | undefined): StatusMeta {
  const meta = REPORT_STATUS_META[(status as ReportStatus) ?? "draft"] ?? {
    key: "",
    tone: "neutral" as StatusTone,
    icon: "ri-question-line",
  };
  return {
    label: meta.key ? (i18n.t(meta.key) as string) : status || "—",
    tone: meta.tone,
    icon: meta.icon,
  };
}

export const EXAM_TYPES = [
  "OCT",
  "Retinografia",
  "Campo Visual",
  "Angiografia",
  "Biometria",
  "Topografia",
  "Paquimetria",
  "Outro",
] as const;

export const MODALITIES = [
  "OCT",
  "Retinografia",
  "Campo Visual",
  "Angiografia",
  "Biometria",
  "Topografia",
  "Paquimetria",
  "Outro",
] as const;

export const EYES = ["OD", "OS", "OU", "NA"] as const;

export const EXAM_SOURCES = [
  "manual",
  "upload",
  "dicom",
  "dicomweb",
  "connector",
  "api",
] as const;

export const PATIENT_STATUSES = ["Novo", "Ativo", "Retorno"] as const;

// Categorias de evento da timeline clínica. Os rótulos/grupos são CHAVES i18n
// resolvidas na renderização (via `timelineMeta`).
interface TimelineCategoryMeta {
  labelKey: string;
  tone: string;
  icon: string;
  groupKey: string;
}

export const TIMELINE_CATEGORIES: Record<string, TimelineCategoryMeta> = {
  "patient.created": { labelKey: "timelineCategory.patient", tone: "bg-secondary-100 text-secondary-700", icon: "ri-user-add-line", groupKey: "timelineCategory.group.patient" },
  "patient.updated": { labelKey: "timelineCategory.patient", tone: "bg-secondary-100 text-secondary-700", icon: "ri-user-settings-line", groupKey: "timelineCategory.group.patient" },
  "exam.created": { labelKey: "timelineCategory.exam", tone: "bg-primary-100 text-primary-700", icon: "ri-scan-2-line", groupKey: "timelineCategory.group.exam" },
  "image.uploaded": { labelKey: "timelineCategory.image", tone: "bg-accent-100 text-accent-700", icon: "ri-image-add-line", groupKey: "timelineCategory.group.image" },
  "report.created": { labelKey: "timelineCategory.report", tone: "bg-secondary-100 text-secondary-700", icon: "ri-file-text-line", groupKey: "timelineCategory.group.report" },
  "report.updated": { labelKey: "timelineCategory.report", tone: "bg-secondary-100 text-secondary-700", icon: "ri-file-edit-line", groupKey: "timelineCategory.group.report" },
  "report.signed": { labelKey: "timelineCategory.report", tone: "bg-primary-100 text-primary-700", icon: "ri-shield-check-line", groupKey: "timelineCategory.group.report" },
  // Legado (eventos antigos migrados dos mocks)
  consultation: { labelKey: "timelineCategory.consultation", tone: "bg-secondary-100 text-secondary-700", icon: "ri-stethoscope-line", groupKey: "timelineCategory.group.consultation" },
  oct: { labelKey: "timelineCategory.oct", tone: "bg-primary-100 text-primary-700", icon: "ri-scan-2-line", groupKey: "timelineCategory.group.exam" },
  retinography: { labelKey: "timelineCategory.retinography", tone: "bg-accent-100 text-accent-700", icon: "ri-image-2-line", groupKey: "timelineCategory.group.exam" },
  report: { labelKey: "timelineCategory.report", tone: "bg-secondary-100 text-secondary-700", icon: "ri-file-text-line", groupKey: "timelineCategory.group.report" },
  ai: { labelKey: "timelineCategory.ai", tone: "bg-accent-100 text-accent-700", icon: "ri-brain-line", groupKey: "timelineCategory.group.ai" },
  retisync: { labelKey: "timelineCategory.retisync", tone: "bg-primary-100 text-primary-700", icon: "ri-time-line", groupKey: "timelineCategory.group.retisync" },
};

export function timelineMeta(eventType: string | null | undefined): {
  label: string;
  tone: string;
  icon: string;
  group: string;
} {
  const meta = TIMELINE_CATEGORIES[eventType ?? ""];
  if (!meta) {
    return {
      label: i18n.t("timelineCategory.event") as string,
      tone: "bg-background-100 text-foreground-600",
      icon: "ri-record-circle-line",
      group: i18n.t("timelineCategory.group.general") as string,
    };
  }
  return {
    label: i18n.t(meta.labelKey) as string,
    tone: meta.tone,
    icon: meta.icon,
    group: i18n.t(meta.groupKey) as string,
  };
}