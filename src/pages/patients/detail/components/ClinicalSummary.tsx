import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import StatusBadge from "@/components/base/StatusBadge";
import { ageFromDob } from "@/lib/clinicalIds";
import { formatDate } from "@/lib/i18nFormat";
import type { Patient } from "@/types/clinical";

const statusKey: Record<string, string> = {
  Ativo: "active",
  Retorno: "return",
  Novo: "new",
};

export default function ClinicalSummary({ patient, examsCount }: { patient: Patient; examsCount: number }) {
  const { t } = useTranslation();
  const sex =
    patient.sex === "F" ? t("patient.meta.sex.female") : patient.sex === "M" ? t("patient.meta.sex.male") : "—";

  const age = patient.dob ? ageFromDob(patient.dob) : null;

  const rows = [
    { label: t("patient.clinical.name"), value: patient.name },
    { label: t("patient.clinical.mrn"), value: patient.medical_record_number || patient.id },
    {
      label: t("patient.clinical.dob"),
      value: patient.dob ? `${formatDate(patient.dob)} · ${t("patient.meta.age", { count: age ?? 0 })}` : "—",
    },
    { label: t("patient.clinical.sex"), value: sex },
    { label: t("patient.clinical.email"), value: patient.email || "—" },
    { label: t("patient.clinical.phone"), value: patient.phone || "—" },
    { label: t("patient.clinical.examsCount"), value: String(examsCount) },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader title={t("patient.summary.demographics")} subtitle={t("patient.summary.clinicalHistory")} />
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
          {rows.map((r) => (
            <div key={r.label}>
              <p className="text-xs text-foreground-500">{r.label}</p>
              <p className="mt-0.5 text-sm font-medium text-foreground-900">{r.value}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title={t("patient.clinical.observations")} subtitle={t("patient.clinical.notes")} />
        <div className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <StatusBadge status={(statusKey[patient.status] ?? "active") as never} label={t(`status.${statusKey[patient.status] ?? "active"}`)} />
            <span className="text-xs text-foreground-400">{t("patient.meta.since", { date: formatDate(patient.created_at) })}</span>
          </div>
          {patient.notes ? (
            <p className="text-sm leading-relaxed text-foreground-700">{patient.notes}</p>
          ) : (
            <p className="text-sm text-foreground-400">{t("patient.clinical.noNotes")}</p>
          )}
        </div>
      </Card>
    </div>
  );
}