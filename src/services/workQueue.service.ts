import { supabase } from "@/lib/supabase";
import { DEMO_MODE } from "@/config/demo";
import { demoWorkQueue } from "@/mocks/synthetic/demoClinical";

export type WorkQueueCategoryKey =
  | "exam-processing"
  | "exam-ready"
  | "report-draft"
  | "report-review"
  | "exam-error"
  | "imaging-unmatched"
  | "imaging-processing"
  | "imaging-error";

export interface WorkQueueItem {
  id: string;
  category: WorkQueueCategoryKey;
  patient: string;
  detail: string;
  modality: string;
  createdAt: string;
  to: string;
  /** i18n key for the action label (translated at render time). */
  action: string;
  /** Acquisition timestamp (may differ from createdAt). */
  acquiredAt?: string;
  /** Responsible physician / assignee, when known. */
  assignedTo?: string | null;
  /** Operational priority. */
  priority?: "high" | "medium" | "low";
  /** i18n key for the current status label. */
  statusKey?: string;
  /** Exam laterality, when applicable. */
  eye?: string | null;
}

export interface WorkQueueCategory {
  key: WorkQueueCategoryKey;
  /** i18n key for the category label. */
  label: string;
  icon: string;
  tone: string;
  /** i18n key for the category description. */
  description: string;
  items: WorkQueueItem[];
}

export interface WorkQueueData {
  categories: WorkQueueCategory[];
  counters: Record<WorkQueueCategoryKey, number>;
  total: number;
}

export async function loadWorkQueue(): Promise<WorkQueueData> {
  if (DEMO_MODE) return demoWorkQueue();

  const [patientsRes, examsRes, reportsRes, studiesRes] = await Promise.all([
    supabase.from("patients").select("id, name"),
    supabase
      .from("exams")
      .select("id, patient_id, type, modality, status, report_status, performed_at, created_at"),
    supabase
      .from("reports")
      .select("id, patient, patient_id, exam, exam_id, type, status, created_at")
      .in("status", ["draft", "review"]),
    supabase
      .from("imaging_studies")
      .select("id, patient_id, patient_name_raw, modality, status, study_description, accession_number, received_at"),
  ]);

  if (patientsRes.error) throw patientsRes.error;
  if (examsRes.error) throw examsRes.error;
  if (reportsRes.error) throw reportsRes.error;
  if (studiesRes.error) throw studiesRes.error;

  const patientName = new Map<string, string>();
  (patientsRes.data ?? []).forEach((p: { id: string; name: string }) =>
    patientName.set(p.id, p.name)
  );

  const exams = (examsRes.data ?? []) as Array<{
    id: string;
    patient_id: string | null;
    type: string;
    modality: string | null;
    status: string;
    report_status: string | null;
    performed_at: string | null;
    created_at: string;
  }>;
  const reports = (reportsRes.data ?? []) as Array<{
    id: string;
    patient: string | null;
    patient_id: string | null;
    exam: string | null;
    exam_id: string | null;
    type: string | null;
    status: string;
    created_at: string;
  }>;

  const processing: WorkQueueItem[] = [];
  const ready: WorkQueueItem[] = [];
  const errors: WorkQueueItem[] = [];

  exams.forEach((e) => {
    const name = e.patient_id ? patientName.get(e.patient_id) ?? "Paciente" : "Paciente";
    const when = e.performed_at ?? e.created_at;
    if (e.status === "processing") {
      processing.push({
        id: e.id,
        category: "exam-processing",
        patient: name,
        detail: e.type,
        modality: e.modality ?? "—",
        createdAt: when,
        to: `/viewer?examId=${e.id}`,
        action: "workQueue.action.track",
      });
    } else if (e.status === "error") {
      errors.push({
        id: e.id,
        category: "exam-error",
        patient: name,
        detail: e.type,
        modality: e.modality ?? "—",
        createdAt: when,
        to: `/viewer?examId=${e.id}`,
        action: "workQueue.action.review",
      });
    } else if ((e.status === "ready" || e.status === "received") && e.report_status !== "signed") {
      ready.push({
        id: e.id,
        category: "exam-ready",
        patient: name,
        detail: e.type,
        modality: e.modality ?? "—",
        createdAt: when,
        to: e.patient_id ? `/patients/${e.patient_id}` : "/patients",
        action: "workQueue.action.createReport",
      });
    }
  });

  const drafts: WorkQueueItem[] = [];
  const reviews: WorkQueueItem[] = [];
  reports.forEach((r) => {
    const item: WorkQueueItem = {
      id: r.id,
      category: r.status === "review" ? "report-review" : "report-draft",
      patient: r.patient ?? "Paciente",
      detail: r.type ?? r.exam ?? "Laudo",
      modality: r.exam ?? "—",
      createdAt: r.created_at,
      to: `/reports/${r.id}`,
      action: r.status === "review" ? "workQueue.action.review" : "workQueue.action.continue",
    };
    if (r.status === "review") reviews.push(item);
    else drafts.push(item);
  });

  const studies = (studiesRes.data ?? []) as Array<{
    id: string;
    patient_id: string | null;
    patient_name_raw: string | null;
    modality: string | null;
    status: string;
    study_description: string | null;
    accession_number: string | null;
    received_at: string;
  }>;

  const imagingUnmatched: WorkQueueItem[] = [];
  const imagingProcessing: WorkQueueItem[] = [];
  const imagingErrors: WorkQueueItem[] = [];

  studies.forEach((s) => {
    const name = s.patient_id
      ? patientName.get(s.patient_id) ?? "Paciente"
      : s.patient_name_raw ?? "Paciente não identificado";
    const detail = s.study_description ?? s.accession_number ?? "Estudo de imagem";
    if (s.status === "unmatched" || s.status === "matching") {
      imagingUnmatched.push({
        id: s.id,
        category: "imaging-unmatched",
        patient: name,
        detail,
        modality: s.modality ?? "—",
        createdAt: s.received_at,
        to: "/devices/unmatched",
        action: "workQueue.action.identify",
      });
    } else if (s.status === "processing" || s.status === "received") {
      imagingProcessing.push({
        id: s.id,
        category: "imaging-processing",
        patient: name,
        detail,
        modality: s.modality ?? "—",
        createdAt: s.received_at,
        to: s.patient_id ? `/patients/${s.patient_id}` : "/devices/unmatched",
        action: "workQueue.action.track",
      });
    } else if (s.status === "error") {
      imagingErrors.push({
        id: s.id,
        category: "imaging-error",
        patient: name,
        detail,
        modality: s.modality ?? "—",
        createdAt: s.received_at,
        to: "/devices/unmatched",
        action: "workQueue.action.review",
      });
    }
  });

  const categories: WorkQueueCategory[] = [
    {
      key: "exam-processing",
      label: "workQueue.category.examProcessing",
      icon: "ri-loader-4-line",
      tone: "bg-secondary-100 text-secondary-700",
      description: "workQueue.categoryDesc.examProcessing",
      items: processing,
    },
    {
      key: "exam-ready",
      label: "workQueue.category.examReady",
      icon: "ri-file-add-line",
      tone: "bg-primary-100 text-primary-700",
      description: "workQueue.categoryDesc.examReady",
      items: ready,
    },
    {
      key: "report-draft",
      label: "workQueue.category.reportDraft",
      icon: "ri-draft-line",
      tone: "bg-secondary-100 text-secondary-700",
      description: "workQueue.categoryDesc.reportDraft",
      items: drafts,
    },
    {
      key: "report-review",
      label: "workQueue.category.reportReview",
      icon: "ri-eye-line",
      tone: "bg-amber-100 text-amber-800",
      description: "workQueue.categoryDesc.reportReview",
      items: reviews,
    },
    {
      key: "exam-error",
      label: "workQueue.category.examError",
      icon: "ri-error-warning-line",
      tone: "bg-rose-100 text-rose-800",
      description: "workQueue.categoryDesc.examError",
      items: errors,
    },
    {
      key: "imaging-unmatched",
      label: "workQueue.category.imagingUnmatched",
      icon: "ri-user-unfollow-line",
      tone: "bg-amber-100 text-amber-800",
      description: "workQueue.categoryDesc.imagingUnmatched",
      items: imagingUnmatched,
    },
    {
      key: "imaging-processing",
      label: "workQueue.category.imagingProcessing",
      icon: "ri-loader-4-line",
      tone: "bg-secondary-100 text-secondary-700",
      description: "workQueue.categoryDesc.imagingProcessing",
      items: imagingProcessing,
    },
    {
      key: "imaging-error",
      label: "workQueue.category.imagingError",
      icon: "ri-error-warning-line",
      tone: "bg-rose-100 text-rose-800",
      description: "workQueue.categoryDesc.imagingError",
      items: imagingErrors,
    },
  ];

  const counters: Record<WorkQueueCategoryKey, number> = {
    "exam-processing": processing.length,
    "exam-ready": ready.length,
    "report-draft": drafts.length,
    "report-review": reviews.length,
    "exam-error": errors.length,
    "imaging-unmatched": imagingUnmatched.length,
    "imaging-processing": imagingProcessing.length,
    "imaging-error": imagingErrors.length,
  };

  return {
    categories,
    counters,
    total:
      processing.length +
      ready.length +
      drafts.length +
      reviews.length +
      errors.length +
      imagingUnmatched.length +
      imagingProcessing.length +
      imagingErrors.length,
  };
}