import { useTranslation } from "react-i18next";

type Tone = "primary" | "accent" | "secondary" | "success" | "warning" | "danger" | "neutral";

export type StatusKey =
  | "completed"
  | "processing"
  | "pending"
  | "draft"
  | "signed"
  | "failed"
  | "attention"
  | "aiAnalyzed"
  | "ready"
  | "warning"
  | "unsupported"
  | "active"
  | "return"
  | "new"
  | "stored"
  | "received"
  | "available"
  | "scheduled"
  | "cancelled";

interface StatusConfig {
  tone: Tone;
  icon: string;
  pulse?: boolean;
}

const STATUS_CONFIG: Record<StatusKey, StatusConfig> = {
  completed: { tone: "success", icon: "ri-checkbox-circle-line" },
  ready: { tone: "success", icon: "ri-check-line" },
  available: { tone: "success", icon: "ri-checkbox-circle-line" },
  active: { tone: "success", icon: "ri-record-circle-line" },
  processing: { tone: "primary", icon: "ri-loader-4-line", pulse: true },
  pending: { tone: "warning", icon: "ri-time-line" },
  attention: { tone: "warning", icon: "ri-alert-line" },
  warning: { tone: "warning", icon: "ri-alert-line" },
  failed: { tone: "danger", icon: "ri-error-warning-line" },
  cancelled: { tone: "danger", icon: "ri-close-circle-line" },
  aiAnalyzed: { tone: "accent", icon: "ri-brain-line" },
  return: { tone: "accent", icon: "ri-arrow-go-back-line" },
  signed: { tone: "primary", icon: "ri-shield-check-line" },
  new: { tone: "secondary", icon: "ri-sparkling-line" },
  draft: { tone: "neutral", icon: "ri-draft-line" },
  stored: { tone: "neutral", icon: "ri-archive-line" },
  received: { tone: "neutral", icon: "ri-inbox-line" },
  unsupported: { tone: "neutral", icon: "ri-eye-off-line" },
  scheduled: { tone: "secondary", icon: "ri-calendar-line" },
};

const toneClasses: Record<Tone, string> = {
  primary: "bg-primary-100 text-primary-800",
  accent: "bg-accent-100 text-accent-800",
  secondary: "bg-secondary-100 text-secondary-800",
  success: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-rose-100 text-rose-800",
  neutral: "bg-background-200 text-foreground-700",
};

interface StatusBadgeProps {
  status: StatusKey;
  /** Optional override; when omitted the translated `status.<key>` label is used. */
  label?: string;
  showIcon?: boolean;
  className?: string;
}

/**
 * Reusable, semantic status badge. Never relies on color alone — always renders an
 * icon and a text label, both of which are localized.
 */
export default function StatusBadge({ status, label, showIcon = true, className = "" }: StatusBadgeProps) {
  const { t } = useTranslation();
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  const text = label ?? t(`status.${status}`);

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneClasses[config.tone]} ${className}`}
    >
      {showIcon && (
        <i className={`${config.icon} text-[13px] ${config.pulse ? "animate-spin" : ""}`} aria-hidden="true" />
      )}
      {text}
    </span>
  );
}