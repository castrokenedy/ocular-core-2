import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import { usePatient } from "@/hooks/usePatient";
import { usePatientExams } from "@/hooks/usePatientExams";
import { usePatientImages } from "@/hooks/useExamImages";
import { useReports } from "@/hooks/useReports";
import { specialists, CURRENT_PHYSICIAN } from "@/mocks/secondOpinions";
import type { ClinicalMediaObject } from "@/pages/patients/detail/components/unified/clinicalMediaModel";
import type { ClinicalSelectionItem } from "@/types/clinicalSelection";
import { buildMediaIndex, expandExamIds, groupSelectedObjects } from "./workspaceModel";
import PatientSummaryPanel from "./components/PatientSummaryPanel";
import SelectedMediaList from "./components/SelectedMediaList";
import MediaPreviewPane from "./components/MediaPreviewPane";
import RequestDetailsPanel, { EMPTY_FORM, type SecondOpinionFormState } from "./components/RequestDetailsPanel";
import AddExamsDrawer from "./components/AddExamsDrawer";
import ReviewDialog from "./components/ReviewDialog";
import type { CreatedRequestState } from "../detail/types";

interface RequestLocationState {
  preselected?: ClinicalSelectionItem[];
}

const DEFAULT_SPECIALIST = specialists[0];

export default function SecondOpinionRequest() {
  const navigate = useNavigate();
  const { patientId = "" } = useParams<{ patientId: string }>();
  const location = useLocation();
  const { t } = useTranslation();

  const preselected = (location.state as RequestLocationState | null)?.preselected ?? [];
  const preselectedExamIds = useMemo(
    () => Array.from(new Set(preselected.map((p) => p.examId).filter(Boolean) as string[])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const patientState = usePatient(patientId);
  const examsState = usePatientExams(patientId);
  const imagesState = usePatientImages(patientId);
  const reportsState = useReports({ patientId, pageSize: 100 });

  const index = useMemo(
    () => buildMediaIndex(examsState.data ?? [], imagesState.data ?? [], reportsState.data?.items ?? []),
    [examsState.data, imagesState.data, reportsState.data]
  );

  const [objectIds, setObjectIds] = useState<string[]>([]);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<SecondOpinionFormState>(() => ({
    ...EMPTY_FORM,
    specialty: DEFAULT_SPECIALIST.specialty,
    specialistId: DEFAULT_SPECIALIST.id,
  }));

  // Aplica a pré-seleção vinda do Clinical Media Browser uma única vez.
  const appliedRef = useRef(false);
  useEffect(() => {
    if (appliedRef.current || examsState.loading) return;
    appliedRef.current = true;
    const seed = expandExamIds(preselectedExamIds, index);
    setObjectIds(seed);
    setPreviewId(seed[0] ?? null);
  }, [index, examsState.loading, preselectedExamIds]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  };

  const groups = useMemo(() => groupSelectedObjects(objectIds, index), [objectIds, index]);
  const previewObject = previewId ? index.objectById.get(previewId) ?? null : null;

  const { examCount, objectCount } = useMemo(() => {
    const exams = new Set<string>();
    let count = 0;
    objectIds.forEach((id) => {
      const o = index.objectById.get(id);
      if (o) {
        exams.add(o.examId);
        count += 1;
      }
    });
    return { examCount: exams.size, objectCount: count };
  }, [objectIds, index]);

  const specialist = useMemo(
    () => specialists.find((s) => s.id === form.specialistId) ?? null,
    [form.specialistId]
  );

  const validation = {
    specialist: !form.specialistId,
    objects: objectCount === 0,
    reason: form.reason.trim().length === 0,
    question: form.question.trim().length === 0,
    consent: form.consent === "unknown",
  };
  const hasErrors = Object.values(validation).some(Boolean);

  const summary = {
    patientName: patientState.data?.name ?? "—",
    specialistName: specialist?.name ?? "—",
    specialistSpecialty: specialist?.specialty ?? "",
    examCount,
    objectCount,
    priority: form.priority,
    consent: form.consent,
    reason: form.reason,
    clinicalQuestion: form.question,
  };

  function addObjects(ids: string[]) {
    setObjectIds((prev) => Array.from(new Set([...prev, ...ids])));
    setPreviewId((prev) => prev ?? ids[0] ?? null);
  }

  function removeObject(id: string) {
    setObjectIds((prev) => {
      const next = prev.filter((x) => x !== id);
      setPreviewId((cur) => (cur === id ? next[0] ?? null : cur));
      return next;
    });
  }

  function openObject(object: ClinicalMediaObject) {
    if (object.isReport) {
      if (object.reportId) navigate(`/reports/${object.reportId}`);
      return;
    }
    navigate(`/viewer?patientId=${patientId}&examId=${object.examId}`);
  }

  function saveDraft() {
    try {
      window.localStorage.setItem(
        `ocular:so-draft:${patientId}`,
        JSON.stringify({ objectIds, form, savedAt: new Date().toISOString() })
      );
    } catch {
      /* armazenamento indisponível — rascunho mantido em memória */
    }
    showToast(t("secondOpinion.workspace.draftSaved"));
  }

  function handleReview() {
    if (hasErrors) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setReviewOpen(true);
  }

  function confirmSend() {
    if (!specialist) return;
    const created: CreatedRequestState = {
      id: "SO-DEMO",
      patientId,
      patientName: patientState.data?.name ?? "—",
      specialistName: specialist.name,
      specialty: specialist.specialty,
      specialtyInstitution: specialist.institution,
      requestingPhysician: CURRENT_PHYSICIAN,
      priority: form.priority,
      reason: form.reason,
      history: form.history,
      clinicalQuestion: form.question,
      consent: form.consent === "obtained" ? "obtained" : "pending",
      objectIds,
      value: specialist.value,
      createdAt: new Date().toISOString(),
    };
    setReviewOpen(false);
    navigate("/second-opinion/SO-DEMO", { state: { created } });
  }

  const loading = patientState.loading || examsState.loading;

  const leftCol = "flex flex-col gap-4 md:col-span-1 lg:col-span-1 lg:max-h-[calc(100vh-210px)]";

  const errorItems = [
    validation.objects && t("secondOpinion.workspace.validation.objects"),
    validation.specialist && t("secondOpinion.workspace.validation.specialist"),
    validation.reason && t("secondOpinion.workspace.validation.reason"),
    validation.question && t("secondOpinion.workspace.validation.question"),
    validation.consent && t("secondOpinion.workspace.validation.consent"),
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-[1640px]">
      <PageHeader
        crumbs={[
          { label: t("nav.section.clinical") },
          { label: t("nav.secondOpinion"), to: "/second-opinion" },
          { label: t("secondOpinion.workspace.crumb") },
        ]}
        title={t("secondOpinion.workspace.title")}
        subtitle={t("secondOpinion.workspace.subtitle")}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,340px)]">
          <div className="h-64 animate-pulse rounded-lg bg-background-100" />
          <div className="h-64 animate-pulse rounded-lg bg-background-100" />
          <div className="h-64 animate-pulse rounded-lg bg-background-100" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,340px)]">
            {/* Coluna esquerda — paciente + itens selecionados */}
            <div className={leftCol}>
              <PatientSummaryPanel
                patient={patientState.data}
                loading={false}
                examCount={examCount}
                objectCount={objectCount}
              />
              <SelectedMediaList
                groups={groups}
                previewId={previewId}
                onSelectPreview={setPreviewId}
                onRemoveObject={removeObject}
                onAddMore={() => setDrawerOpen(true)}
              />
            </div>

            {/* Centro — preview */}
            <div className="flex flex-col gap-4 md:col-span-1 lg:col-span-1">
              <MediaPreviewPane object={previewObject} onOpenViewer={openObject} />
            </div>

            {/* Coluna direita — dados da solicitação + resumo */}
            <div className="flex flex-col gap-4 md:col-span-2 lg:col-span-1">
              <RequestDetailsPanel
                form={form}
                onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
                errors={{
                  specialist: showErrors && validation.specialist,
                  reason: showErrors && validation.reason,
                  question: showErrors && validation.question,
                  consent: showErrors && validation.consent,
                }}
              />

              <section className="rounded-lg border border-primary-200 bg-primary-50/60 p-4">
                <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary-800">
                  <i className="ri-list-check-2" aria-hidden="true" />
                  {t("secondOpinion.workspace.summary.title")}
                </h3>
                <dl className="space-y-2 text-sm">
                  <Row label={t("secondOpinion.workspace.summary.patient")} value={summary.patientName} />
                  <Row label={t("secondOpinion.workspace.summary.specialist")} value={summary.specialistName} />
                  <Row label={t("secondOpinion.workspace.summary.exams")} value={String(examCount)} />
                  <Row label={t("secondOpinion.workspace.summary.objects")} value={String(objectCount)} />
                  <Row
                    label={t("secondOpinion.workspace.summary.priority")}
                    value={t(`secondOpinion.workspace.priority.${form.priority}`)}
                    accent={form.priority === "urgent"}
                  />
                  <Row
                    label={t("secondOpinion.workspace.summary.consent")}
                    value={
                      form.consent === "obtained"
                        ? t("secondOpinion.workspace.consent.obtained")
                        : form.consent === "pending"
                          ? t("secondOpinion.workspace.consent.pending")
                          : t("secondOpinion.workspace.consent.unknown")
                    }
                  />
                </dl>
              </section>
            </div>
          </div>

          {/* Erros inline */}
          {showErrors && hasErrors && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50/70 px-4 py-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-rose-700">
                <i className="ri-error-warning-line" aria-hidden="true" />
                {t("secondOpinion.workspace.validation.title")}
              </p>
              <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-xs text-rose-600">
                {errorItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Ações */}
          <div className="mt-4 flex flex-col-reverse items-stretch gap-2 rounded-lg border border-background-200 bg-background-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={() => navigate(`/patients/${patientId}`)}
              className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
            >
              {t("secondOpinion.workspace.cancel")}
            </button>
            <button
              type="button"
              onClick={saveDraft}
              className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
            >
              <i className="ri-save-line" aria-hidden="true" />
              {t("secondOpinion.workspace.saveDraft")}
            </button>
            <button
              type="button"
              onClick={handleReview}
              className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
            >
              <i className="ri-file-search-line" aria-hidden="true" />
              {t("secondOpinion.workspace.review")}
            </button>
          </div>
        </>
      )}

      <AddExamsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        index={index}
        preselectedObjectIds={objectIds}
        onAdd={addObjects}
      />

      <ReviewDialog
        open={reviewOpen}
        summary={summary}
        groups={groups}
        onClose={() => setReviewOpen(false)}
        onConfirm={confirmSend}
      />

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[9998] -translate-x-1/2 rounded-md border border-primary-200 bg-background-50 px-4 py-2.5 text-sm font-medium text-foreground-800">
          <i className="ri-checkbox-circle-line mr-1.5 text-primary-600" aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-foreground-500">{label}</dt>
      <dd className={`truncate font-semibold ${accent ? "text-accent-700" : "text-foreground-900"}`}>{value}</dd>
    </div>
  );
}