import { useTranslation } from "react-i18next";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import MediaSurface from "./MediaSurface";
import type { ComposeDateGroup } from "../workspaceModel";
import type { ConsentState } from "./RequestDetailsPanel";

export interface ReviewSummary {
  patientName: string;
  specialistName: string;
  specialistSpecialty: string;
  priority: "routine" | "urgent";
  consent: ConsentState;
  examCount: number;
  objectCount: number;
  reason: string;
  clinicalQuestion: string;
}

interface Props {
  open: boolean;
  summary: ReviewSummary;
  groups: ComposeDateGroup[];
  onClose: () => void;
  onConfirm: () => void;
}

const consentLabelKey = (consent: ConsentState) =>
  consent === "obtained"
    ? "secondOpinion.workspace.consent.obtained"
    : consent === "pending"
      ? "secondOpinion.workspace.consent.pending"
      : "secondOpinion.workspace.consent.unknown";

/**
 * Etapa de revisão final: mostra paciente, especialista, especialidade,
 * prioridade, motivo, pergunta clínica, consentimento e os objetos clínicos
 * anexados com thumbnails compactos. Nenhum dado é enviado ao backend.
 */
export default function ReviewDialog({ open, summary, groups, onClose, onConfirm }: Props) {
  const { t } = useTranslation();

  if (!open) return null;

  const headerRows: { label: string; value: string; accent?: boolean }[] = [
    { label: t("secondOpinion.workspace.summary.patient"), value: summary.patientName },
    { label: t("secondOpinion.workspace.summary.specialist"), value: summary.specialistName || "—" },
    { label: t("secondOpinion.workspace.specialty"), value: summary.specialistSpecialty || "—" },
    {
      label: t("secondOpinion.workspace.summary.priority"),
      value: t(`secondOpinion.workspace.priority.${summary.priority}`),
      accent: summary.priority === "urgent",
    },
    {
      label: t("secondOpinion.workspace.summary.consent"),
      value: t(consentLabelKey(summary.consent)),
    },
    { label: t("secondOpinion.workspace.summary.exams"), value: String(summary.examCount) },
    { label: t("secondOpinion.workspace.summary.objects"), value: String(summary.objectCount) },
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground-950/50" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-background-200 bg-background-50">
        <div className="flex items-center justify-between border-b border-background-200 px-5 py-3.5">
          <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-foreground-950">
            <i className="ri-file-search-line text-primary-600" aria-hidden="true" />
            {t("secondOpinion.workspace.reviewTitle")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"
            aria-label={t("secondOpinion.workspace.addDrawer.close")}
          >
            <i className="ri-close-line text-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <p className="mb-3 text-xs text-foreground-500">{t("secondOpinion.workspace.reviewDesc")}</p>

          {/* Resumo */}
          <dl className="space-y-2 rounded-md border border-background-200 bg-background-100/60 p-3">
            {headerRows.map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-3 text-sm">
                <dt className="text-foreground-500">{r.label}</dt>
                <dd className={`truncate font-semibold ${r.accent ? "text-accent-700" : "text-foreground-900"}`}>
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Texto clínico */}
          <div className="mt-4 space-y-3">
            <TextBlock label={t("secondOpinion.workspace.reason")} value={summary.reason} />
            <TextBlock label={t("secondOpinion.workspace.clinicalQuestion")} value={summary.clinicalQuestion} />
          </div>

          {/* Objetos clínicos anexados */}
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
              {t("secondOpinion.workspace.summary.objects")}
            </p>
            {groups.length === 0 ? (
              <p className="rounded-md border border-dashed border-background-300 px-3 py-6 text-center text-xs text-foreground-500">
                {t("secondOpinion.workspace.empty")}
              </p>
            ) : (
              <div className="space-y-3">
                {groups.map((group) => (
                  <div key={group.date}>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-foreground-600">
                      {group.date === "unknown"
                        ? t("patient.unified.matrix.dateColumn")
                        : formatDate(`${group.date}T00:00:00.000Z`)}
                    </p>
                    <div className="space-y-2">
                      {group.studies.map((study) => (
                        <div key={`${group.date}-${study.examId}`}>
                          <p className="mb-1 text-[11px] font-semibold text-foreground-500">
                            {examTypeLabel(study.vm.type)}
                            {study.vm.eye ? ` · ${t(`eye.${study.vm.eye}`)}` : ""}
                          </p>
                          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {study.objects.map((object) => (
                              <li
                                key={object.id}
                                className="overflow-hidden rounded-md border border-background-200 bg-background-50"
                              >
                                <span className="block aspect-[4/3] w-full overflow-hidden bg-background-100">
                                  <MediaSurface object={object} className="h-full w-full" />
                                </span>
                                <span className="block truncate px-1.5 py-1 text-[10px] font-medium text-foreground-600">
                                  {t(object.labelKey)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-background-200 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            {t("secondOpinion.workspace.back")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            <i className="ri-send-plane-line" aria-hidden="true" />
            {t("secondOpinion.workspace.submit")}
          </button>
        </div>
      </div>
    </div>
  );
}

function TextBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-background-200 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-400">{label}</p>
      <p className="mt-0.5 text-sm leading-relaxed text-foreground-800">{value || "—"}</p>
    </div>
  );
}