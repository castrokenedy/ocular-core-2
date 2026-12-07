import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import StatusBadge from "@/components/base/StatusBadge";
import { ageFromDob } from "@/lib/clinicalIds";
import { formatDate } from "@/lib/i18nFormat";
import type { Patient } from "@/types/clinical";

const statusKey: Record<string, string> = {
  Ativo: "active",
  Retorno: "return",
  Novo: "new",
};

interface PatientHeaderProps {
  patient: Patient;
  onNewExam: () => void;
  onRefresh: () => void;
}

/**
 * Compact patient identity bar.
 *
 * A single horizontal band that keeps only the essential clinical identifiers
 * (name, status, age, record, last exam, exam count) and the two primary
 * actions (New Exam / Actions). The patient name lives here as the page H1 —
 * the breadcrumb above carries navigation context, so the name is never
 * repeated twice in the viewport. Secondary quick actions (Second Opinion /
 * Imaging Workspace / Viewer) are deliberately NOT duplicated here; they live
 * once, next to the workspace navigation.
 */
export default function PatientHeader({ patient, onNewExam, onRefresh }: PatientHeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const age = patient.dob ? ageFromDob(patient.dob) : null;
  const sexLabel =
    patient.sex === "F"
      ? t("patient.meta.sex.female")
      : patient.sex === "M"
        ? t("patient.meta.sex.male")
        : t("patient.meta.sex.unknown");

  const meta = [
    { icon: "ri-cake-2-line", value: age != null ? t("patient.meta.age", { count: age }) : "—", hint: sexLabel },
    {
      icon: "ri-fingerprint-line",
      value: patient.medical_record_number || patient.id,
      hint: t("patient.meta.record"),
      mono: true,
    },
    {
      icon: "ri-calendar-check-line",
      value: patient.last_exam ? formatDate(patient.last_exam) : "—",
      hint: t("patient.meta.lastExam"),
    },
    { icon: "ri-file-list-3-line", value: String(patient.exam_count ?? 0), hint: t("patient.meta.exams") },
  ];

  // Secondary actions only — never duplicates the workspace quick actions.
  const actions = [
    { icon: "ri-refresh-line", label: t("patient.action.refresh"), run: onRefresh },
    { icon: "ri-file-text-line", label: t("patient.action.generateReport"), run: () => navigate("/reports") },
    { icon: "ri-file-copy-line", label: t("patient.action.requestRecord"), run: undefined },
    { icon: "ri-time-line", label: t("patient.action.scheduleFollowUp"), run: undefined },
  ];

  return (
    <div className="mb-4 rounded-lg border border-background-200 bg-background-50">
      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Identity */}
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-500 font-heading text-sm font-bold text-background-50 dark:text-foreground-950">
            {patient.name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-heading text-lg font-bold text-foreground-950">{patient.name}</h1>
              <StatusBadge
                status={(statusKey[patient.status] ?? "active") as never}
                label={t(`status.${statusKey[patient.status] ?? "active"}`)}
              />
            </div>
          </div>
        </div>

        {/* Clinical identifiers */}
        <dl className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {meta.map((m) => (
            <div key={m.hint} className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-background-100 text-foreground-400">
                <i className={`${m.icon} text-sm`} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">{m.hint}</dt>
                <dd className={`truncate text-sm font-semibold text-foreground-900 ${m.mono ? "font-mono text-xs" : ""}`}>
                  {m.value}
                </dd>
              </div>
            </div>
          ))}
        </dl>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onNewExam}
            className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-md border border-background-300 bg-background-50 px-4 py-2 text-sm font-medium text-foreground-700 transition-colors hover:bg-background-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <i className="ri-add-circle-line mr-1.5" aria-hidden="true" /> {t("patient.action.newExam")}
          </button>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background-50 dark:text-foreground-950"
            >
              <i className="ri-more-2-fill mr-1.5" aria-hidden="true" /> {t("patient.action.actions")}
              <i className={`ri-arrow-down-s-line ml-1 transition-transform ${menuOpen ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-lg border border-background-200 bg-background-50 shadow-lg"
              >
                {actions.map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      a.run?.();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-left text-sm text-foreground-700 transition-colors hover:bg-background-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-400"
                  >
                    <i className={`${a.icon} text-base text-foreground-400`} aria-hidden="true" />
                    {a.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}