import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Badge from "@/components/base/Badge";
import { usePatient } from "@/hooks/usePatient";
import { usePatientExams } from "@/hooks/usePatientExams";
import { usePatientImages } from "@/hooks/useExamImages";
import { useReports } from "@/hooks/useReports";
import { formatDate } from "@/lib/i18nFormat";
import {
  secondOpinions,
  buildStatusTimeline,
  CURRENT_SPECIALIST,
  type SecondOpinionStatus,
} from "@/mocks/secondOpinions";
import {
  buildMediaIndex,
  groupSelectedObjects,
} from "@/pages/second-opinion/request/workspaceModel";
import { groupMediaByDate } from "@/pages/patients/detail/components/unified/clinicalMediaModel";
import type { ClinicalMediaObject } from "@/pages/patients/detail/components/unified/clinicalMediaModel";
import StatusTimeline from "./components/StatusTimeline";
import DetailMediaSection from "./components/DetailMediaSection";
import MediaLightbox from "./components/MediaLightbox";
import ParecerSection from "./components/ParecerSection";
import EmitParecerModal from "./components/EmitParecerModal";
import type { CreatedRequestState, DetailRouteState } from "./types";

const statusTone: Record<SecondOpinionStatus, "warning" | "accent" | "secondary" | "success" | "neutral"> = {
  "Aguardando Consentimento": "warning",
  "Aguardando Especialista": "accent",
  "Em Análise": "secondary",
  "Parecer Emitido": "success",
  Concluído: "neutral",
};

const statusKey: Record<SecondOpinionStatus, string> = {
  "Aguardando Consentimento": "secondOpinion.status.awaitingConsent",
  "Aguardando Especialista": "secondOpinion.status.awaitingSpecialist",
  "Em Análise": "secondOpinion.status.inReview",
  "Parecer Emitido": "secondOpinion.status.opinionIssued",
  Concluído: "secondOpinion.status.completed",
};

export default function SecondOpinionDetail() {
  const { id = "" } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const created = (location.state as DetailRouteState | null)?.created ?? null;
  const mock = secondOpinions.find((s) => s.id === id) ?? null;

  const patientId = created?.patientId ?? mock?.patientId ?? "";
  const patientState = usePatient(patientId);
  const examsState = usePatientExams(patientId);
  const imagesState = usePatientImages(patientId);
  const reportsState = useReports({ patientId, pageSize: 200 });

  const index = useMemo(
    () => buildMediaIndex(examsState.data ?? [], imagesState.data ?? [], reportsState.data?.items ?? []),
    [examsState.data, imagesState.data, reportsState.data]
  );

  const groups = useMemo(() => {
    if (created) return groupSelectedObjects(created.objectIds, index);
    if (mock) {
      const matched = Array.from(index.vms.values()).filter((vm) =>
        mock.sentStudies.some(
          (s) => s.examType === vm.type && (s.eye === vm.eye || s.eye === "OU" || vm.eye === "OU")
        )
      );
      return groupMediaByDate(matched);
    }
    return [];
  }, [created, mock, index]);

  const orderedGroups = useMemo(
    () =>
      groups.slice().sort((a, b) => {
        if (a.date === "unknown") return 1;
        if (b.date === "unknown") return -1;
        return b.date.localeCompare(a.date);
      }),
    [groups]
  );

  const [statusOverride, setStatusOverride] = useState<SecondOpinionStatus | null>(null);
  const [parecerOverride, setParecerOverride] = useState<{ text: string; date: string } | null>(null);
  const [lightbox, setLightbox] = useState<ClinicalMediaObject | null>(null);
  const [emitOpen, setEmitOpen] = useState(false);
  const mediaRef = useRef<HTMLDivElement>(null);

  if (!created && !mock) {
    return (
      <div className="mx-auto max-w-[1200px]">
        <PageHeader
          crumbs={[
            { label: t("nav.section.clinical") },
            { label: t("nav.secondOpinion"), to: "/second-opinion" },
            { label: t("secondOpinion.detail.crumb") },
          ]}
          title={t("secondOpinion.detail.heading")}
        />
        <div className="rounded-lg border border-background-200 bg-background-50 p-12 text-center">
          <i className="ri-error-warning-line text-4xl text-foreground-300" aria-hidden="true" />
          <p className="mt-3 text-sm text-foreground-500">{t("secondOpinion.detail.notFound")}</p>
          <Link
            to="/second-opinion"
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            <i className="ri-arrow-left-line" aria-hidden="true" />
            {t("secondOpinion.detail.back")}
          </Link>
        </div>
      </div>
    );
  }

  const baseStatus: SecondOpinionStatus = created
    ? created.consent === "obtained"
      ? "Aguardando Especialista"
      : "Aguardando Consentimento"
    : mock!.status;
  const status = statusOverride ?? baseStatus;
  const steps = buildStatusTimeline(status);

  const view = {
    patientName: created?.patientName ?? mock!.patient,
    requestingPhysician: created?.requestingPhysician ?? mock!.requestingPhysician,
    specialistName: created?.specialistName ?? mock!.specialist,
    specialty: created?.specialty ?? mock!.specialty,
    priority: created?.priority ?? mock!.priority,
    createdAt: created?.createdAt ?? mock!.createdAt,
    value: created?.value ?? mock!.value,
    reason: created?.reason ?? mock!.reason,
    clinicalQuestion: created?.clinicalQuestion ?? mock!.clinicalQuestion,
    history: created?.history ?? mock!.history ?? "",
    consent: created?.consent ?? mock!.consent,
  };

  const parecerText = parecerOverride?.text ?? mock?.parecer ?? null;
  const parecerDate = parecerOverride?.date ?? mock?.parecerDate ?? null;

  const isReceived = view.specialistName === CURRENT_SPECIALIST;
  const canEmit = isReceived && status === "Em Análise" && !parecerText;

  const currencyLocale = i18n.language.startsWith("pt") ? "pt-BR" : "en-US";
  const formatCurrency = (v: number) =>
    v.toLocaleString(currencyLocale, { style: "currency", currency: "BRL" });

  function openObject(object: ClinicalMediaObject) {
    if (object.isReport) {
      if (object.reportId) navigate(`/reports/${object.reportId}`);
      return;
    }
    navigate(`/viewer?patientId=${patientId}&examId=${object.examId}`);
  }

  function openViewer(object: ClinicalMediaObject) {
    navigate(`/viewer?patientId=${patientId}&examId=${object.examId}`);
  }

  function confirmEmit(text: string) {
    setParecerOverride({ text, date: new Date().toISOString() });
    setStatusOverride("Parecer Emitido");
    setEmitOpen(false);
  }

  const loading = examsState.loading || patientState.loading;

  const facts: { icon: string; label: string; value: string }[] = [
    { icon: "ri-user-line", label: t("secondOpinion.detail.patient"), value: view.patientName },
    { icon: "ri-stethoscope-line", label: t("secondOpinion.detail.requesting"), value: view.requestingPhysician },
    { icon: "ri-user-star-line", label: t("secondOpinion.detail.specialist"), value: view.specialistName },
    { icon: "ri-bar-chart-box-line", label: t("secondOpinion.detail.specialty"), value: view.specialty },
    { icon: "ri-calendar-line", label: t("secondOpinion.detail.date"), value: formatDate(view.createdAt) },
    { icon: "ri-money-dollar-circle-line", label: t("secondOpinion.detail.value"), value: formatCurrency(view.value) },
  ];

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[
          { label: t("nav.section.clinical") },
          { label: t("nav.secondOpinion"), to: "/second-opinion" },
          { label: t("secondOpinion.detail.crumb") },
        ]}
        title={`${t("secondOpinion.detail.heading")} · ${id}`}
        subtitle={t("secondOpinion.detail.subtitle")}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={statusTone[status]} dot>{t(statusKey[status])}</Badge>
            {view.priority === "urgent" && (
              <span className="flex items-center gap-1 rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-semibold text-accent-800">
                <i className="ri-flashlight-line" aria-hidden="true" />
                {t("secondOpinion.workspace.priority.urgent")}
              </span>
            )}
          </div>
        }
      />

      {created && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-primary-200 bg-primary-50/70 px-4 py-3 text-sm text-primary-900">
          <i className="ri-information-line mt-0.5 text-primary-600" aria-hidden="true" />
          <p>{t("secondOpinion.detail.demoCreated")}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="space-y-4">
          {/* Cabeçalho clínico */}
          <section className="rounded-lg border border-background-200 bg-background-50 p-4">
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label} className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
                    <i className={`${f.icon} text-xs`} aria-hidden="true" />
                    {f.label}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-foreground-900">{f.value}</p>
                </div>
              ))}
            </div>
          </section>

          <StatusTimeline steps={steps} />

          <div ref={mediaRef}>
            <DetailMediaSection
              groups={orderedGroups}
              loading={loading}
              onPreview={setLightbox}
              onOpen={openObject}
              onOpenViewer={openViewer}
            />
          </div>

          {parecerText && (
            <ParecerSection specialistName={view.specialistName} date={parecerDate} text={parecerText} />
          )}
        </div>

        {/* Coluna lateral — resumo clínico + ações */}
        <div className="space-y-4">
          <section className="rounded-lg border border-background-200 bg-background-50 p-4">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-foreground-700">
              {t("secondOpinion.detail.summary")}
            </h2>
            <dl className="space-y-3 text-sm">
              <Field label={t("secondOpinion.workspace.reason")} value={view.reason} />
              <Field label={t("secondOpinion.workspace.clinicalQuestion")} value={view.clinicalQuestion} />
              {view.history && <Field label={t("secondOpinion.workspace.history")} value={view.history} />}
            </dl>
            <div className="mt-4 flex items-center gap-2 border-t border-background-200 pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
                {t("secondOpinion.detail.consent")}
              </span>
              <span
                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  view.consent === "obtained"
                    ? "bg-primary-100 text-primary-800"
                    : "bg-background-100 text-foreground-500"
                }`}
              >
                <i className={view.consent === "obtained" ? "ri-shield-check-line" : "ri-shield-line"} aria-hidden="true" />
                {view.consent === "obtained"
                  ? t("secondOpinion.workspace.consent.obtained")
                  : t("secondOpinion.workspace.consent.pending")}
              </span>
            </div>
          </section>

          <section className="rounded-lg border border-background-200 bg-background-50 p-4">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-foreground-700">
              {t("secondOpinion.detail.actions")}
            </h2>
            <div className="flex flex-col gap-2">
              {(status === "Aguardando Consentimento" || status === "Aguardando Especialista") && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(`/second-opinion/request/${patientId}`)}
                    className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
                  >
                    <i className="ri-edit-line" aria-hidden="true" />
                    {t("secondOpinion.detail.action.edit")}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/second-opinion")}
                    className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
                  >
                    <i className="ri-close-circle-line" aria-hidden="true" />
                    {t("secondOpinion.detail.action.cancel")}
                  </button>
                </>
              )}

              {status === "Em Análise" && (
                <>
                  <button
                    type="button"
                    onClick={() => mediaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-secondary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-secondary-600"
                  >
                    <i className="ri-eye-line" aria-hidden="true" />
                    {t("secondOpinion.detail.action.view")}
                  </button>
                  {canEmit && (
                    <button
                      type="button"
                      onClick={() => setEmitOpen(true)}
                      className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
                    >
                      <i className="ri-send-plane-line" aria-hidden="true" />
                      {t("secondOpinion.detail.emit.title")}
                    </button>
                  )}
                </>
              )}

              {(status === "Parecer Emitido" || status === "Concluído") && (
                <>
                  <button
                    type="button"
                    onClick={() => mediaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-secondary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-secondary-600"
                  >
                    <i className="ri-eye-line" aria-hidden="true" />
                    {t("secondOpinion.detail.action.view")}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
                  >
                    <i className="ri-printer-line" aria-hidden="true" />
                    {t("secondOpinion.detail.action.print")}
                  </button>
                </>
              )}

              <Link
                to="/second-opinion"
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
              >
                <i className="ri-arrow-left-line" aria-hidden="true" />
                {t("secondOpinion.detail.back")}
              </Link>
            </div>
          </section>
        </div>
      </div>

      <MediaLightbox
        object={lightbox}
        onClose={() => setLightbox(null)}
        onOpen={openObject}
        onOpenViewer={openViewer}
      />

      <EmitParecerModal open={emitOpen} onClose={() => setEmitOpen(false)} onConfirm={confirmEmit} />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-foreground-400">{label}</dt>
      <dd className="mt-0.5 text-sm leading-relaxed text-foreground-800">{value}</dd>
    </div>
  );
}