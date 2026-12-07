/**
 * OCULAR — Demo Clinical Selectors (INVESTOR DEMO 04)
 *
 * Single source of truth for the operational surfaces of the demonstration
 * (Dashboard KPIs, charts, Work Queue, Reports and Recent Activity).
 *
 * Everything here is DERIVED from the deterministic synthetic dataset
 * (`dataset.ts`) — never from a parallel hardcoded list — so numbers are always
 * explainable and consistent across screens. A report shown in "Reports" is the
 * exact same record surfaced in the Work Queue, because both read the same exam.
 *
 * Used only when Demo Mode is active. Real mode keeps hitting the backend.
 */
import {
  getDemoPatientExams,
  syntheticExams,
  syntheticPatients,
} from "@/mocks/synthetic/dataset";
import { buildDemoExamImages, getDemoAssets } from "@/mocks/synthetic/demoImaging";
import type { ExamRecord } from "@/types/examRecord";
import type { Report, ReportStatus, Device, ExamImage } from "@/types/clinical";
import type {
  WorkQueueCategory,
  WorkQueueCategoryKey,
  WorkQueueData,
  WorkQueueItem,
} from "@/services/workQueue.service";

/** Canonical "now" of the whole demonstration. Fixed — never the real clock. */
export const DEMO_NOW_ISO = "2026-10-05T12:00:00.000Z";
export const DEMO_TODAY_KEY = "2026-10-05";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MIN_MS = 60_000;

/** Human-readable modality labels (professional English, language-neutral). */
const MODALITY_LABELS: Record<string, string> = {
  OCT: "OCT",
  FUNDUS: "Fundus",
  VISUAL_FIELD: "Visual Field",
  TOPOGRAPHY: "Topography",
  DOCUMENT: "Anterior Segment",
  TOMOGRAPHY: "Pachymetry",
};

function modalityLabel(code: string): string {
  return MODALITY_LABELS[code] ?? code;
}

// ─────────────────────────────────────────────────────────────
// Dashboard KPIs
// ─────────────────────────────────────────────────────────────
export interface DemoDashboardKpis {
  studiesToday: number;
  processing: number;
  unmatched: number;
  imagingErrors: number;
  pendingReports: number;
  patients: number;
}

export function demoDashboardKpis(): DemoDashboardKpis {
  let studiesToday = 0;
  let processing = 0;
  let pendingReports = 0;
  for (const e of syntheticExams) {
    if (e.performedAt.slice(0, 10) === DEMO_TODAY_KEY) studiesToday += 1;
    if (e.status === "processing") processing += 1;
    if (e.reportStatus === "draft" || e.reportStatus === "review") pendingReports += 1;
  }
  const patients = syntheticPatients.length;
  // Operational edge-cases (unmatched studies / ingestion failures) are proportionally
  // derived from the dataset so they remain small, plausible and explainable.
  const unmatched = Math.max(1, Math.round(patients * 0.008));
  const imagingErrors = Math.max(1, Math.round(syntheticExams.length * 0.001));
  return { studiesToday, processing, unmatched, imagingErrors, pendingReports, patients };
}

// ─────────────────────────────────────────────────────────────
// Charts — volume by period + modality distribution
// ─────────────────────────────────────────────────────────────
export interface DemoVolumePoint {
  date: string;
  exams: number;
  reports: number;
}

/** Exam/report volume for the last `days` days, ending on the demo "today". */
export function demoExamVolumeByPeriod(days = 7): DemoVolumePoint[] {
  const anchor = new Date(`${DEMO_TODAY_KEY}T00:00:00.000Z`).getTime();
  const out: DemoVolumePoint[] = [];
  const buckets = new Map<string, DemoVolumePoint>();
  for (let i = days - 1; i >= 0; i -= 1) {
    const key = new Date(anchor - i * DAY_MS).toISOString().slice(0, 10);
    const point: DemoVolumePoint = { date: key, exams: 0, reports: 0 };
    buckets.set(key, point);
    out.push(point);
  }
  for (const e of syntheticExams) {
    const bucket = buckets.get(e.performedAt.slice(0, 10));
    if (!bucket) continue;
    bucket.exams += 1;
    if (e.reportStatus !== "pending") bucket.reports += 1;
  }
  return out;
}

export interface DemoModalitySlice {
  name: string;
  value: number;
  count: number;
}

/** Modality distribution (percentage) across the whole synthetic dataset. */
export function demoModalityDistribution(): DemoModalitySlice[] {
  const counts = new Map<string, number>();
  for (const e of syntheticExams) {
    counts.set(e.clinicalModality, (counts.get(e.clinicalModality) ?? 0) + 1);
  }
  const total = syntheticExams.length || 1;
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([code, count]) => ({
      name: modalityLabel(code),
      value: Math.round((count / total) * 100),
      count,
    }));
}

// ─────────────────────────────────────────────────────────────
// Reports (derived from exam report lifecycle)
// ─────────────────────────────────────────────────────────────
/**
 * A report exists for every exam whose report lifecycle has started
 * (draft / review / signed). Exams still "pending" have no report yet — they
 * appear in the Work Queue as "ready without report" instead.
 */
function examHasReport(exam: ExamRecord): boolean {
  return exam.reportStatus !== "pending";
}

function examToReport(exam: ExamRecord): Report {
  const performed = new Date(exam.performedAt).getTime();
  const created = new Date(performed + 20 * MIN_MS).toISOString();
  const updated = new Date(performed + 2 * HOUR_MS).toISOString();
  return {
    id: `RPT-${exam.id}`,
    organization_id: "demo",
    patient: exam.patientName,
    patient_id: exam.patientId,
    exam: exam.examType,
    exam_id: exam.id,
    type: exam.examType,
    physician: exam.physician,
    partner_doctor: "Not Applicable",
    status: exam.reportStatus as ReportStatus,
    findings: null,
    impression: null,
    conduct: null,
    diagnosis: null,
    recommendations: null,
    exam_date: exam.performedAt,
    signed_at: exam.reportStatus === "signed" ? updated : null,
    created_at: created,
    updated_at: updated,
  };
}

export function listDemoReports(params: {
  status?: string;
  patientId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
} = {}): { items: Report[]; count: number } {
  const { status = "Todos", patientId, search = "", page = 0, pageSize = 20 } = params;
  let rows = syntheticExams.filter(examHasReport).map(examToReport);
  if (patientId) rows = rows.filter((r) => r.patient_id === patientId);
  if (status && status !== "Todos") rows = rows.filter((r) => r.status === status);
  const term = search.trim().toLowerCase();
  if (term) {
    rows = rows.filter(
      (r) =>
        (r.patient ?? "").toLowerCase().includes(term) ||
        (r.exam ?? "").toLowerCase().includes(term) ||
        r.id.toLowerCase().includes(term)
    );
  }
  rows = rows.slice().sort(
    (a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()
  );
  const count = rows.length;
  const from = page * pageSize;
  return { items: rows.slice(from, from + pageSize), count };
}

export function getDemoReport(id: string | undefined | null): Report | null {
  if (!id) return null;
  const examId = id.startsWith("RPT-") ? id.slice(4) : id;
  const exam = syntheticExams.find((e) => e.id === examId);
  return exam && examHasReport(exam) ? examToReport(exam) : null;
}

/** Reports belonging to a patient (used by the patient workspace demo path). */
export function getDemoPatientReports(patientId: string | undefined | null): Report[] {
  if (!patientId) return [];
  return getDemoPatientExams(patientId)
    .filter(examHasReport)
    .map(examToReport);
}

/** Convenience counts for the hero-patient coherence reporting. */
export function demoReportCounts() {
  let draft = 0;
  let review = 0;
  let signed = 0;
  for (const e of syntheticExams) {
    if (e.reportStatus === "draft") draft += 1;
    else if (e.reportStatus === "review") review += 1;
    else if (e.reportStatus === "signed") signed += 1;
  }
  return { draft, review, signed, total: draft + review + signed };
}

// ─────────────────────────────────────────────────────────────
// Work Queue
// ─────────────────────────────────────────────────────────────
type Priority = "high" | "medium" | "low";

function priorityFor(exam: ExamRecord): Priority {
  if (exam.status === "attention") return "high";
  if (exam.status === "processing" || exam.reportStatus === "review") return "medium";
  return "low";
}

function statusKeyFor(exam: ExamRecord): string {
  switch (exam.status) {
    case "processing":
      return "workQueue.status.processing";
    case "attention":
      return "workQueue.status.attention";
    case "pending":
      return "workQueue.status.pending";
    case "draft":
      return "workQueue.status.draft";
    case "signed":
      return "workQueue.status.signed";
    default:
      if (exam.reportStatus === "review") return "workQueue.status.review";
      if (exam.reportStatus === "draft") return "workQueue.status.draft";
      return "workQueue.status.completed";
  }
}

function toItem(exam: ExamRecord, category: WorkQueueCategoryKey, actionKey: string): WorkQueueItem {
  return {
    id: exam.id,
    category,
    patient: exam.patientName,
    detail: exam.examType,
    modality: modalityLabel(exam.modalityCode),
    createdAt: exam.performedAt,
    acquiredAt: exam.performedAt,
    to: `/exams/${exam.id}`,
    action: actionKey,
    assignedTo: exam.physician,
    priority: priorityFor(exam),
    statusKey: statusKeyFor(exam),
    eye: exam.eye,
  };
}

const PER_CATEGORY_LIMIT = 12;

function cap(items: WorkQueueItem[]): WorkQueueItem[] {
  return items
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, PER_CATEGORY_LIMIT);
}

export function demoWorkQueue(): WorkQueueData {
  const processing: WorkQueueItem[] = [];
  const ready: WorkQueueItem[] = [];
  const drafts: WorkQueueItem[] = [];
  const reviews: WorkQueueItem[] = [];
  const errors: WorkQueueItem[] = [];

  for (const e of syntheticExams) {
    if (e.status === "processing") {
      processing.push(toItem(e, "exam-processing", "workQueue.action.track"));
    } else if (e.status === "attention") {
      errors.push(toItem(e, "exam-error", "workQueue.action.review"));
    } else if (e.reportStatus === "pending" && (e.status === "completed" || e.status === "signed")) {
      ready.push(toItem(e, "exam-ready", "workQueue.action.createReport"));
    } else if (e.reportStatus === "review") {
      reviews.push(toItem(e, "report-review", "workQueue.action.review"));
    } else if (e.reportStatus === "draft") {
      drafts.push(toItem(e, "report-draft", "workQueue.action.continue"));
    }
  }

  const categories: WorkQueueCategory[] = [
    {
      key: "exam-processing",
      label: "workQueue.category.examProcessing",
      icon: "ri-loader-4-line",
      tone: "bg-secondary-100 text-secondary-700",
      description: "workQueue.categoryDesc.examProcessing",
      items: cap(processing),
    },
    {
      key: "exam-ready",
      label: "workQueue.category.examReady",
      icon: "ri-file-add-line",
      tone: "bg-primary-100 text-primary-700",
      description: "workQueue.categoryDesc.examReady",
      items: cap(ready),
    },
    {
      key: "report-draft",
      label: "workQueue.category.reportDraft",
      icon: "ri-draft-line",
      tone: "bg-secondary-100 text-secondary-700",
      description: "workQueue.categoryDesc.reportDraft",
      items: cap(drafts),
    },
    {
      key: "report-review",
      label: "workQueue.category.reportReview",
      icon: "ri-eye-line",
      tone: "bg-amber-100 text-amber-800",
      description: "workQueue.categoryDesc.reportReview",
      items: cap(reviews),
    },
    {
      key: "exam-error",
      label: "workQueue.category.examError",
      icon: "ri-error-warning-line",
      tone: "bg-rose-100 text-rose-800",
      description: "workQueue.categoryDesc.examError",
      items: cap(errors),
    },
  ];

  const counters: Record<WorkQueueCategoryKey, number> = {
    "exam-processing": processing.length,
    "exam-ready": ready.length,
    "report-draft": drafts.length,
    "report-review": reviews.length,
    "exam-error": errors.length,
    "imaging-unmatched": 0,
    "imaging-processing": 0,
    "imaging-error": 0,
  };

  return {
    categories,
    counters,
    total: processing.length + ready.length + drafts.length + reviews.length + errors.length,
  };
}

// ─────────────────────────────────────────────────────────────
// Devices (derived from the equipment actually present in the dataset)
// ─────────────────────────────────────────────────────────────
export function demoDevices(): Device[] {
  const seen = new Map<string, Device>();
  const rooms = ["Room 1", "Room 2", "Room 3", "Room 4"];
  for (const e of syntheticExams) {
    if (seen.has(e.device)) continue;
    const idx = seen.size;
    const parts = e.device.split(" ");
    const model = parts.length > 1 ? parts.slice(1).join(" ") : e.device;
    seen.set(e.device, {
      id: `DV-${String(idx + 1).padStart(2, "0")}`,
      organization_id: "demo",
      manufacturer: e.manufacturer,
      model,
      serial: e.device.replace(/\s+/g, "-").toUpperCase().slice(0, 12),
      unit: "Retina Institute",
      room: rooms[idx % rooms.length],
      status: "active",
      last_communication: DEMO_NOW_ISO,
      integration: "DICOM",
      integration_type: "dicom",
      maintenance: null,
      updated_at: null,
    });
  }
  return Array.from(seen.values()).sort((a, b) =>
    (a.manufacturer ?? "").localeCompare(b.manufacturer ?? "")
  );
}

// ─────────────────────────────────────────────────────────────
// Recent activity (dashboard)
// ─────────────────────────────────────────────────────────────
export interface DemoActivityRow {
  id: string;
  title: string;
  detail: string;
  time: string;
  icon: string;
  tone: string;
  to: string;
}

function activityMeta(exam: ExamRecord): { title: string; icon: string; tone: string } {
  if (exam.reportStatus === "signed") {
    return { title: `Report signed — ${exam.examType}`, icon: "ri-shield-check-line", tone: "bg-emerald-100 text-emerald-700" };
  }
  if (exam.reportStatus === "review") {
    return { title: `${exam.examType} — awaiting review`, icon: "ri-eye-line", tone: "bg-amber-100 text-amber-700" };
  }
  if (exam.status === "processing") {
    return { title: `${exam.examType} — processing`, icon: "ri-loader-4-line", tone: "bg-secondary-100 text-secondary-700" };
  }
  if (exam.aiStatus === "analyzed") {
    return { title: `${exam.examType} — AI analyzed`, icon: "ri-brain-line", tone: "bg-accent-100 text-accent-700" };
  }
  return { title: `${exam.examType} acquired`, icon: "ri-scan-2-line", tone: "bg-primary-100 text-primary-700" };
}

export function demoRecentActivity(limit = 8): DemoActivityRow[] {
  return syntheticExams.slice(0, limit).map((e) => {
    const meta = activityMeta(e);
    return {
      id: e.id,
      title: meta.title,
      detail: `${e.patientName} · ${e.device}`,
      time: e.performedAt,
      icon: meta.icon,
      tone: meta.tone,
      to: `/exams/${e.id}`,
    };
  });
}

// ─────────────────────────────────────────────────────────────
// Hero patient summary (coherence reporting / tests)
// ─────────────────────────────────────────────────────────────
export interface DemoHeroSummary {
  id: string;
  name: string;
  exams: number;
  reports: number;
  signedReports: number;
  reviewReports: number;
  processing: number;
}

export function demoHeroSummaries(): DemoHeroSummary[] {
  return syntheticPatients
    .filter((p) => ["SYN-000001", "SYN-000002", "SYN-000003"].includes(p.id))
    .map((p) => {
      const exams = getDemoPatientExams(p.id);
      const reports = exams.filter(examHasReport);
      return {
        id: p.id,
        name: p.name,
        exams: exams.length,
        reports: reports.length,
        signedReports: reports.filter((e) => e.reportStatus === "signed").length,
        reviewReports: reports.filter((e) => e.reportStatus === "review").length,
        processing: exams.filter((e) => e.status === "processing").length,
      };
    });
}

// ─────────────────────────────────────────────────────────────
// Images gallery (derived from the same demo imaging source)
// ─────────────────────────────────────────────────────────────
export function listDemoImages(params: {
  patientId?: string;
  modality?: string;
  eye?: string;
  page?: number;
  pageSize?: number;
} = {}): { items: ExamImage[]; count: number } {
  const { patientId, modality, eye, page = 0, pageSize = 24 } = params;
  let rows = buildDemoExamImages(syntheticExams);
  if (patientId) rows = rows.filter((r) => r.patient_id === patientId);
  if (modality && modality !== "all" && modality !== "Todas") rows = rows.filter((r) => r.modality === modality);
  if (eye && eye !== "all" && eye !== "Todos") rows = rows.filter((r) => r.eye === eye);
  rows = rows
    .slice()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const count = rows.length;
  const from = page * pageSize;
  return { items: rows.slice(from, from + pageSize), count };
}

/** Modality codes actually present in the demo imaging (for the filter). */
export function demoImageModalities(): string[] {
  return Array.from(new Set(buildDemoExamImages(syntheticExams).map((r) => r.modality).filter(Boolean)))
    .filter((m): m is string => Boolean(m))
    .sort();
}

// ─────────────────────────────────────────────────────────────
// Golden-path preload (optional, best-effort)
// ─────────────────────────────────────────────────────────────
const GOLDEN_PATIENT_ID = "SYN-000001";

/**
 * Warms up browser cache for Michael Thompson's essential assets (OCT + Fundus,
 * 2025 previous & 2026 current, OD/OS) — a handful of images only, never the whole
 * dataset. Runs on idle so it never blocks the initial render.
 */
export function preloadGoldenPathAssets(): void {
  if (typeof window === "undefined") return;
  const urls = new Set<string>();
  for (const e of syntheticExams) {
    if (e.patientId !== GOLDEN_PATIENT_ID) continue;
    if (e.modalityCode !== "OCT" && e.modalityCode !== "FUNDUS") continue;
    const year = new Date(e.performedAt).getUTCFullYear();
    if (year !== 2025 && year !== 2026) continue;
    (["OD", "OS"] as const).forEach((eye) => {
      const assets = getDemoAssets(GOLDEN_PATIENT_ID, e.modalityCode, eye, year);
      if (assets && assets[0]) urls.add(assets[0]);
    });
  }
  const run = () => {
    urls.forEach((u) => {
      const img = new Image();
      img.decoding = "async";
      img.src = u;
    });
  };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
  if (typeof w.requestIdleCallback === "function") w.requestIdleCallback(run, { timeout: 4000 });
  else window.setTimeout(run, 1500);
}