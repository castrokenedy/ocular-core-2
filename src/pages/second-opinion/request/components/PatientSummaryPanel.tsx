import { useTranslation } from "react-i18next";
import { ageFromDob } from "@/lib/clinicalIds";
import { formatDate } from "@/lib/i18nFormat";
import type { Patient } from "@/types/clinical";

interface Props {
  patient: Patient | null;
  loading: boolean;
  examCount: number;
  objectCount: number;
}

/** Painel compacto do paciente — coluna esquerda do workspace. */
export default function PatientSummaryPanel({ patient, loading, examCount, objectCount }: Props) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="rounded-lg border border-background-200 bg-background-50 p-4">
        <div className="h-10 w-10 animate-pulse rounded-full bg-background-100" />
        <div className="mt-3 h-3.5 w-2/3 animate-pulse rounded bg-background-100" />
        <div className="mt-2 h-2.5 w-1/2 animate-pulse rounded bg-background-100" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="rounded-lg border border-background-200 bg-background-50 p-4 text-sm text-foreground-500">
        {t("secondOpinion.workspace.patientUnknown")}
      </div>
    );
  }

  const sexLabel =
    patient.sex === "F"
      ? t("patient.meta.sex.female")
      : patient.sex === "M"
        ? t("patient.meta.sex.male")
        : t("patient.meta.sex.unknown");

  const facts: { icon: string; label: string; value: string }[] = [
    { icon: "ri-fingerprint-line", label: t("secondOpinion.workspace.record"), value: patient.medical_record_number || patient.id },
    { icon: "ri-cake-2-line", label: t("secondOpinion.workspace.age"), value: patient.dob ? t("patient.meta.age", { count: ageFromDob(patient.dob) ?? 0 }) : "—" },
    { icon: "ri-user-line", label: t("secondOpinion.workspace.sex"), value: sexLabel },
    { icon: "ri-calendar-line", label: t("patient.meta.lastExam"), value: patient.last_exam ? formatDate(patient.last_exam) : "—" },
  ];

  return (
    <section className="rounded-lg border border-background-200 bg-background-50 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-accent-500 text-sm font-bold text-background-50">
          {patient.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
        </span>
        <div className="min-w-0">
          <h2 className="truncate font-heading text-sm font-bold text-foreground-950">{patient.name}</h2>
          <p className="truncate text-xs text-foreground-500">{t("secondOpinion.workspace.patient")}</p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
              <i className={`${f.icon} text-xs`} aria-hidden="true" />
              {f.label}
            </dt>
            <dd className="mt-0.5 truncate text-xs font-semibold text-foreground-900">{f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-background-200 pt-3">
        <div className="rounded-md bg-background-100 px-2.5 py-1.5 text-center">
          <p className="text-base font-bold text-foreground-950">{examCount}</p>
          <p className="text-[10px] font-medium uppercase tracking-wider text-foreground-400">
            {t("secondOpinion.workspace.summary.exams")}
          </p>
        </div>
        <div className="rounded-md bg-accent-100/70 px-2.5 py-1.5 text-center">
          <p className="text-base font-bold text-accent-900">{objectCount}</p>
          <p className="text-[10px] font-medium uppercase tracking-wider text-accent-800">
            {t("secondOpinion.workspace.summary.objects")}
          </p>
        </div>
      </div>
    </section>
  );
}