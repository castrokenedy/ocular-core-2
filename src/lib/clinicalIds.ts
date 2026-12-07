// Geração de identificadores clínicos amigáveis.
// O ID interno continua sendo um identificador técnico; o número de prontuário
// (medical_record_number) é o identificador exibido na interface (ex.: OC-000184).

import { formatDate, formatDateTime } from "@/lib/i18nFormat";

export function newInternalId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}-${rand.toUpperCase()}`;
}

export function newMedicalRecordNumber(): string {
  const n = Math.floor(100000 + Math.random() * 899999);
  return `OC-${String(n).padStart(6, "0")}`;
}

export function newExamId(): string {
  return newInternalId("EX");
}

export function newReportId(): string {
  return newInternalId("R");
}

/**
 * Locale-aware date + time. Kept under the legacy name for compatibility, but
 * now delegates to the centralized formatter so it follows the active language
 * (pt-BR → 05 OUT 2026 às 09:42 · en-US → OCT 05, 2026 • 9:42 AM).
 */
export function formatDateTimePtBr(value?: string | null): string {
  if (!value) return "—";
  return formatDateTime(value);
}

/**
 * Locale-aware date (pt-BR → 05 OUT 2026 · en-US → OCT 05, 2026).
 * Delegates to the centralized formatter; the legacy name is kept so existing
 * call sites become language-aware without further changes.
 */
export function formatDatePtBr(value?: string | null): string {
  if (!value) return "—";
  return formatDate(value);
}

export function ageFromDob(dob?: string | null): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  return Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000));
}