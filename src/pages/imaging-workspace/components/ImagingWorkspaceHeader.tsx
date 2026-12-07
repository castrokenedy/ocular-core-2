import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ageFromDob, formatDatePtBr } from "@/lib/clinicalIds";
import type { Patient } from "@/types/clinical";

interface ImagingWorkspaceHeaderProps {
  patient: Patient;
  organizationLabel?: string | null;
  examCount: number;
  studyCount: number;
  imageCount: number;
  refreshing?: boolean;
  onRefresh: () => void;
  controls?: ReactNode;
}

/**
 * Header compacto do Clinical Imaging Workspace.
 * Apenas dados reais do paciente — sem inferir sexo, idade ou unidade.
 */
export default function ImagingWorkspaceHeader({
  patient,
  organizationLabel,
  examCount,
  studyCount,
  imageCount,
  refreshing = false,
  onRefresh,
  controls,
}: ImagingWorkspaceHeaderProps) {
  const { t } = useTranslation();
  const age = ageFromDob(patient.dob);
  const initials = patient.name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  const facts = [
    {
      icon: "ri-fingerprint-line",
      label: t("workspace.header.record"),
      value: patient.medical_record_number || patient.id.slice(0, 12),
    },
    {
      icon: "ri-cake-2-line",
      label: t("workspace.header.birth"),
      value: patient.dob ? formatDatePtBr(patient.dob) : t("workspace.header.notProvided"),
    },
    {
      icon: "ri-user-line",
      label: t("workspace.header.ageSex"),
      value: `${age !== null ? t("workspace.header.years", { age }) : "—"} · ${
        patient.sex === "F"
          ? t("workspace.header.female")
          : patient.sex === "M"
          ? t("workspace.header.male")
          : t("workspace.header.notProvided")
      }`,
    },
  ];

  return (
    <header className="flex flex-col gap-2 border-b border-background-200 bg-background-50 px-3 py-2 md:px-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          to={`/patients/${patient.id}`}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-foreground-500 transition-colors hover:bg-background-100"
          title={t("workspace.header.backTitle")}
        >
          <i className="ri-arrow-left-line text-lg" />
        </Link>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-500 text-[11px] font-bold text-background-50">
          {initials}
        </span>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-heading text-base font-bold text-foreground-950">
              {patient.name}
            </h1>
            <span className="hidden shrink-0 rounded-full bg-secondary-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-secondary-800 sm:inline">
              {t("workspace.header.badge")}
            </span>
          </div>
          <dl className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-0.5">
            {facts.map((f) => (
              <div key={f.label} className="flex items-center gap-1.5">
                <i className={`${f.icon} text-[11px] text-foreground-400`} />
                <dt className="sr-only">{f.label}</dt>
                <dd className="text-[11px] text-foreground-600">{f.value}</dd>
              </div>
            ))}
            {organizationLabel && (
              <div className="flex items-center gap-1.5">
                <i className="ri-building-2-line text-[11px] text-foreground-400" />
                <dd className="text-[11px] text-foreground-600">{organizationLabel}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        {controls}

        <div className="flex items-center gap-3 rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5">
          {[
            { label: t("workspace.header.exams"), value: examCount },
            { label: t("workspace.header.studies"), value: studyCount },
            { label: t("workspace.header.images"), value: imageCount },
          ].map((s) => (
            <div key={s.label} className="flex items-baseline gap-1">
              <span className="text-sm font-bold text-foreground-950">{s.value}</span>
              <span className="text-[10px] uppercase tracking-wider text-foreground-400">{s.label}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-background-300 bg-background-50 px-2.5 text-xs font-medium text-foreground-700 transition-colors hover:bg-background-100 disabled:opacity-50"
        >
          <i className={`ri-refresh-line ${refreshing ? "animate-spin" : ""}`} /> {t("workspace.header.refresh")}
        </button>
      </div>
    </header>
  );
}