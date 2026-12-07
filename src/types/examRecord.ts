import type { DataProvenance } from "@/lib/dataProvenance";
import type { ClinicalModality } from "@/types/imaging";

/** Eye values actually used by the clinical catalogue (canonical, never inferred). */
export type ExamEye = "OD" | "OS" | "OU";

/** Exam-level workflow status shown across the Exams experience. */
export type ExamUiStatus =
  | "completed"
  | "processing"
  | "pending"
  | "draft"
  | "signed"
  | "attention";

/** AI analysis availability for an exam. */
export type AiUiStatus = "analyzed" | "processing" | "available" | "none";

/** Report lifecycle status for an exam. */
export type ReportUiStatus = "signed" | "draft" | "review" | "pending";

/** Purely presentational "scan family" used by the local synthetic thumbnail. */
export type ScanKind = "oct" | "fundus" | "visual_field" | "anterior" | "topography";

/**
 * ExamRecord — the view model consumed by the Exams list and the Exam Workspace.
 *
 * It is deliberately decoupled from the raw HTTP/DB representation: real backend
 * rows are mapped into this shape at the service boundary, and the synthetic demo
 * dataset produces it natively. Components never depend on the DB columns.
 */
export interface ExamRecord {
  id: string;
  patientId: string;
  patientName: string;
  mrn: string;
  /** Human-facing exam name, e.g. "Macular OCT". */
  examType: string;
  /** Clinical modality (shared vocabulary with the Imaging Core). */
  clinicalModality: ClinicalModality;
  /** Short modality code for compact chips, e.g. "OCT" / "FUNDUS". */
  modalityCode: string;
  eye: ExamEye;
  device: string;
  manufacturer: string;
  physician: string;
  /** ISO-8601 acquisition timestamp. */
  performedAt: string;
  status: ExamUiStatus;
  aiStatus: AiUiStatus;
  aiScore: number | null;
  reportStatus: ReportUiStatus;
  seriesCount: number;
  imageCount: number;
  /** Free-text quality hint for the demo (e.g. "Excellent"). */
  quality: string;
  scanKind: ScanKind;
  /** Deterministic seed driving the local synthetic thumbnail. */
  scanSeed: number;
  studyInstanceUid: string;
  accessionNumber: string;
  provenance: DataProvenance;
}

/** A single acquisition series inside an exam (Images tab). */
export interface ExamSeriesRecord {
  id: string;
  examId: string;
  label: string;
  eye: ExamEye;
  modalityCode: string;
  imageCount: number;
  scanKind: ScanKind;
  scanSeed: number;
}

export interface ExamListParams {
  search?: string;
  dateFrom?: string | null;
  dateTo?: string | null;
  modality?: string | null;
  eye?: string | null;
  device?: string | null;
  physician?: string | null;
  status?: string | null;
  aiStatus?: string | null;
  reportStatus?: string | null;
  sortBy?: "performedAt" | "patientName" | "status";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface ExamKpis {
  total: number;
  today: number;
  pendingReports: number;
  aiAnalyzed: number;
  processing: number;
}