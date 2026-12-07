import type { Exam } from "@/types/clinical";
import type { ClinicalModality } from "@/types/imaging";
import { normalizeModality } from "@/lib/imagingModalities";
import type {
  AiUiStatus,
  ExamEye,
  ExamRecord,
  ExamUiStatus,
  ReportUiStatus,
  ScanKind,
} from "@/types/examRecord";

/** Maps a backend `ExamStatus` to the Exams UI workflow status. */
function statusToUi(status: string | null | undefined): ExamUiStatus {
  switch (status) {
    case "signed":
      return "signed";
    case "reported":
      return "completed";
    case "ready":
      return "completed";
    case "processing":
    case "received":
      return "processing";
    case "scheduled":
      return "pending";
    case "cancelled":
    case "error":
      return "attention";
    default:
      return "completed";
  }
}

function reportToUi(status: string | null | undefined): ReportUiStatus {
  switch (status) {
    case "signed":
      return "signed";
    case "review":
      return "review";
    case "draft":
      return "draft";
    default:
      return "pending";
  }
}

function aiToUi(status: string | null | undefined): AiUiStatus {
  if (!status) return "none";
  const s = status.toLowerCase();
  if (s.includes("process")) return "processing";
  if (s.includes("concl") || s.includes("analy") || s.includes("done") || s === "ready") return "analyzed";
  return "available";
}

function eyeFrom(value: string | null | undefined): ExamEye {
  return value === "OD" || value === "OS" || value === "OU" ? value : "OU";
}

function scanKindFor(modalityCode: string | null | undefined, modality: ClinicalModality | null): ScanKind {
  const c = (modalityCode ?? "").toUpperCase();
  if (modality === "VISUAL_FIELD") return "visual_field";
  if (modality === "TOPOGRAPHY") return "topography";
  if (modality === "DOCUMENT") return "anterior";
  if (modality === "FUNDUS") return "fundus";
  if (c.includes("UWF")) return "fundus";
  return "oct";
}

/** Stable seed from an id so real exams also get a deterministic local thumbnail. */
function seedFromId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) % 100000;
  return h;
}

export function examToRecord(
  exam: Exam,
  patient?: { name: string; mrn: string | null }
): ExamRecord {
  const clinicalModality = normalizeModality(exam.modality) ?? normalizeModality(exam.type) ?? ("UNKNOWN" as ClinicalModality);
  return {
    id: exam.id,
    patientId: exam.patient_id ?? "",
    patientName: patient?.name ?? exam.patient_id ?? "—",
    mrn: patient?.mrn ?? "—",
    examType: exam.type || "Exam",
    clinicalModality,
    modalityCode: (exam.modality ?? exam.type ?? "—").toString().slice(0, 12),
    eye: eyeFrom(exam.eye),
    device: exam.device ?? "—",
    manufacturer: exam.device ?? "—",
    physician: exam.partner_doctor ?? "—",
    performedAt: exam.performed_at ?? exam.created_at ?? new Date().toISOString(),
    status: statusToUi(exam.status),
    aiStatus: aiToUi(exam.ai_status),
    aiScore: exam.ai_confidence ?? null,
    reportStatus: reportToUi(exam.report_status),
    seriesCount: 1,
    imageCount: 0,
    quality: "—",
    scanKind: scanKindFor(exam.modality, clinicalModality),
    scanSeed: seedFromId(exam.id),
    studyInstanceUid: exam.study_instance_uid ?? "—",
    accessionNumber: exam.accession_number ?? "—",
    provenance: exam.provenance ?? "real",
  };
}