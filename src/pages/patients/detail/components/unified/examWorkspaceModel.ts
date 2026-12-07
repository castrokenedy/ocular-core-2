/**
 * Sprint 3.1A — Modelo de apresentação do workspace unificado.
 *
 * Constrói o view model "Exame → Séries → Imagens" a partir das entidades clínicas
 * já disponíveis (Exam / ExamImage / Report). Em Demo Mode enriquece com o dataset
 * sintético (contagem de séries/imagens, scan kind e thumbnail), preservando sempre
 * o modelo de dados original — nada é achatado.
 */
import { DEMO_MODE } from "@/config/demo";
import { buildSeries, getDemoExam } from "@/mocks/synthetic/dataset";
import { getExamAsset } from "@/mocks/synthetic/demoImaging";
import { normalizeModality } from "@/lib/imagingModalities";
import type { Exam, ExamImage, Report } from "@/types/clinical";
import type { ClinicalModality } from "@/types/imaging";
import type { ExamUiStatus, ReportUiStatus, ScanKind } from "@/types/examRecord";
import type { ClinicalSelectionItem } from "@/types/clinicalSelection";

export interface UnifiedImageVm {
  id: string;
  url: string | null;
  filename: string;
  eye: string | null;
  modality: string | null;
}

export interface UnifiedSeriesVm {
  id: string;
  label: string;
  eye: string | null;
  modalityCode: string;
  imageCount: number;
  scanKind: ScanKind;
  scanSeed: number;
  image: UnifiedImageVm | null;
}

export interface UnifiedExamVm {
  id: string;
  patientId: string | null;
  type: string;
  modalityCode: string | null;
  clinicalModality: ClinicalModality | null;
  eye: string | null;
  device: string | null;
  performedAt: string | null;
  status: ExamUiStatus;
  reportStatus: ReportUiStatus;
  reportId: string | null;
  seriesCount: number;
  imageCount: number;
  scanKind: ScanKind;
  scanSeed: number;
  thumbnailUrl: string | null;
  series: UnifiedSeriesVm[];
}

function seedFromId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) % 100000;
  return h;
}

function examUiStatus(status: string | null | undefined): ExamUiStatus {
  switch (status) {
    case "signed":
      return "signed";
    case "ready":
    case "reported":
      return "completed";
    case "processing":
    case "received":
      return "processing";
    case "scheduled":
      return "pending";
    case "error":
    case "cancelled":
      return "attention";
    default:
      return "completed";
  }
}

function reportUiStatus(status: string | null | undefined): ReportUiStatus {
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

/** Família visual do placeholder local (nunca inventa exame real). */
export function scanKindForModality(modality: string | null | undefined): ScanKind {
  const m = normalizeModality(modality);
  if (m === "VISUAL_FIELD") return "visual_field";
  if (m === "TOPOGRAPHY") return "topography";
  if (m === "FUNDUS") return "fundus";
  if (m === "DOCUMENT") return "anterior";
  return "oct";
}

function toImageVm(img: ExamImage): UnifiedImageVm {
  return {
    id: img.id,
    url: img.url ?? null,
    filename: img.filename,
    eye: img.eye,
    modality: img.modality,
  };
}

/** Agrupa imagens reais por olho quando não há dataset sintético enriquecido. */
function groupImagesToSeries(examId: string, images: ExamImage[], fallbackKind: ScanKind, seed: number): UnifiedSeriesVm[] {
  const groups = new Map<string, ExamImage[]>();
  images.forEach((img) => {
    const key = img.eye ?? "NA";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(img);
  });
  return Array.from(groups.entries()).map(([eye, list], index) => ({
    id: `${examId}-S${index + 1}`,
    label: eye,
    eye: eye === "NA" ? null : eye,
    modalityCode: list[0]?.modality ?? "—",
    imageCount: list.length,
    scanKind: fallbackKind,
    scanSeed: seed + index * 17,
    image: list[0] ? toImageVm(list[0]) : null,
  }));
}

/**
 * Constrói os view models do workspace a partir das entidades do prontuário.
 * A ordem de entrada é preservada; a ordenação é responsabilidade da UI.
 */
export function buildUnifiedExams(exams: Exam[], images: ExamImage[], reports: Report[]): UnifiedExamVm[] {
  return exams.map((exam) => {
    const record = DEMO_MODE ? getDemoExam(exam.id) : null;
    const examImages = images.filter((i) => i.exam_id === exam.id);
    const seed = record?.scanSeed ?? seedFromId(exam.id);
    const fallbackKind = record?.scanKind ?? scanKindForModality(exam.modality);

    const series: UnifiedSeriesVm[] = record
      ? buildSeries(record).map((s) => {
          const match = examImages.find((i) => (i.eye ?? "NA") === s.eye) ?? null;
          return {
            id: s.id,
            label: s.label,
            eye: s.eye,
            modalityCode: s.modalityCode,
            imageCount: s.imageCount,
            scanKind: s.scanKind,
            scanSeed: s.scanSeed,
            image: match ? toImageVm(match) : null,
          };
        })
      : groupImagesToSeries(exam.id, examImages, fallbackKind, seed);

    const report = reports.find((r) => r.exam_id === exam.id) ?? null;
    const eye = record?.eye ?? exam.eye ?? null;
    const thumbnailEye = eye === "OS" ? "OS" : "OD";
    const thumbnailUrl = record
      ? getExamAsset(record, thumbnailEye)
      : examImages.find((i) => i.url)?.url ?? null;

    return {
      id: exam.id,
      patientId: exam.patient_id ?? null,
      type: exam.type,
      modalityCode: record?.modalityCode ?? exam.modality,
      clinicalModality: record?.clinicalModality ?? normalizeModality(exam.modality),
      eye,
      device: exam.device ?? null,
      performedAt: exam.performed_at ?? null,
      status: examUiStatus(exam.status),
      reportStatus: reportUiStatus(report?.status ?? exam.report_status),
      reportId: report?.id ?? null,
      seriesCount: record?.seriesCount ?? series.length,
      imageCount: record?.imageCount ?? examImages.length,
      scanKind: fallbackKind,
      scanSeed: seed,
      thumbnailUrl,
      series,
    };
  });
}

/**
 * Item de seleção de um exame. Centralizado aqui para que o card, o workspace e
 * o drag compartilhem exatamente a mesma forma (com os campos de apresentação).
 */
export function examSelectionItem(vm: UnifiedExamVm): ClinicalSelectionItem {
  return {
    id: `exam:${vm.id}`,
    type: "exam",
    examId: vm.id,
    label: vm.type,
    date: vm.performedAt,
    laterality: vm.eye,
    modality: vm.modalityCode,
    thumbnailUrl: vm.thumbnailUrl,
    device: vm.device,
    scanKind: vm.scanKind,
    scanSeed: vm.scanSeed,
    reportAvailable: vm.reportStatus !== "pending",
    seriesCount: vm.seriesCount,
    imageCount: vm.imageCount,
  };
}

export function seriesSelectionItem(vm: UnifiedExamVm, s: UnifiedSeriesVm): ClinicalSelectionItem {
  return {
    id: `series:${vm.id}:${s.id}`,
    type: "series",
    examId: vm.id,
    seriesId: s.id,
    label: s.label,
    date: vm.performedAt,
    laterality: s.eye,
    modality: s.modalityCode,
    thumbnailUrl: s.image?.url ?? null,
    scanKind: s.scanKind,
    scanSeed: s.scanSeed,
  };
}