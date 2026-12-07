/**
 * Unified Patient Clinical Timeline — view model (frontend only).
 *
 * VISÃO complementar ao Clinical Media Browser. Reconstrói o histórico
 * longitudinal do paciente a partir das MESMAS fontes já existentes
 * (exames → UnifiedExamVm, laudos → Report, segundas opiniões → mock local),
 * sem duplicar lógica de dados e sem tocar no backend.
 *
 * A hierarquia clínica é preservada: nada é achatado nem inventado.
 */
import {
  buildUnifiedExams,
  type UnifiedExamVm,
} from "@/pages/patients/detail/components/unified/examWorkspaceModel";
import { secondOpinions } from "@/mocks/secondOpinions";
import type { Exam, ExamImage, Report } from "@/types/clinical";
import type { ClinicalModality } from "@/types/imaging";
import type { ScanKind } from "@/types/examRecord";

/** Categoria clínica de um evento da linha do tempo. */
export type TimelineEventCategory = "exam" | "imaging" | "report" | "secondOpinion";

/** Marco de uma solicitação de segunda opinião exibido na timeline. */
export type SecondOpinionPhase = "requested" | "inReview" | "opinionIssued";

export interface ClinicalTimelineEvent {
  id: string;
  category: TimelineEventCategory;
  /** Data ISO do evento (para ordenação e agrupamento por dia). */
  date: string;
  /** Tipo técnico do exame (resolvido para rótulo local via examTypeLabel). */
  rawType: string | null;
  /** Chave i18n do título quando o evento não é um exame (laudo / segunda opinião). */
  titleKey: string | null;
  /** Linha secundária curta (equipamento / especialidade / tipo de laudo). */
  detail: string | null;
  modality: ClinicalModality | null;
  modalityCode: string | null;
  laterality: string | null;
  thumbnailUrl: string | null;
  scanKind: ScanKind;
  scanSeed: number;
  /** Navegação. */
  examId: string | null;
  reportId: string | null;
  requestId: string | null;
  phase: SecondOpinionPhase | null;
  /** Estudos equivalentes em outras datas (visão longitudinal). */
  relatedCount: number;
  relatedExamIds: string[];
}

export interface ClinicalTimelineData {
  events: ClinicalTimelineEvent[];
}

/** Modalidades tratadas como "imagens" (fotografia / documento). */
const IMAGING_MODALITIES = new Set<ClinicalModality>(["FUNDUS", "ANGIOGRAPHY", "DOCUMENT"]);

function categoryForModality(modality: ClinicalModality | null): TimelineEventCategory {
  return modality && IMAGING_MODALITIES.has(modality) ? "imaging" : "exam";
}

/** Dois exames são equivalentes quando compartilham modalidade e contexto ocular. */
function isEquivalent(a: UnifiedExamVm, b: UnifiedExamVm): boolean {
  if (!a.clinicalModality || a.clinicalModality !== b.clinicalModality) return false;
  if (a.eye && b.eye && a.eye !== "OU" && b.eye !== "OU") return a.eye === b.eye;
  return true;
}

function isoOf(value: string | null | undefined): string {
  return value ?? "";
}

export function buildClinicalTimeline(
  exams: Exam[],
  images: ExamImage[],
  reports: Report[],
  patientId: string
): ClinicalTimelineData {
  const vms = buildUnifiedExams(exams, images, reports);
  const events: ClinicalTimelineEvent[] = [];

  // ── Exames e imagens ─────────────────────────────────────
  vms.forEach((vm) => {
    const related = vms.filter((other) => isEquivalent(other, vm));
    events.push({
      id: `exam:${vm.id}`,
      category: categoryForModality(vm.clinicalModality),
      date: isoOf(vm.performedAt),
      rawType: vm.type,
      titleKey: null,
      detail: vm.device,
      modality: vm.clinicalModality,
      modalityCode: vm.modalityCode,
      laterality: vm.eye,
      thumbnailUrl: vm.thumbnailUrl,
      scanKind: vm.scanKind,
      scanSeed: vm.scanSeed,
      examId: vm.id,
      reportId: vm.reportId,
      requestId: null,
      phase: null,
      relatedCount: related.length,
      relatedExamIds: related.map((r) => r.id),
    });
  });

  // ── Laudos ───────────────────────────────────────────────
  const seenReports = new Set<string>();
  reports.forEach((report) => {
    if (!report.id || seenReports.has(report.id)) return;
    seenReports.add(report.id);
    const vm = vms.find((v) => v.id === report.exam_id) ?? null;
    events.push({
      id: `report:${report.id}`,
      category: "report",
      date: isoOf(report.signed_at ?? report.updated_at ?? report.created_at ?? vm?.performedAt),
      rawType: null,
      titleKey:
        report.status === "signed"
          ? "patient.clinicalTimeline.event.reportSigned"
          : "patient.clinicalTimeline.event.reportDraft",
      detail: vm?.device ?? null,
      modality: vm?.clinicalModality ?? null,
      modalityCode: vm?.modalityCode ?? null,
      laterality: vm?.eye ?? null,
      thumbnailUrl: null,
      scanKind: vm?.scanKind ?? "oct",
      scanSeed: vm?.scanSeed ?? 0,
      examId: report.exam_id ?? null,
      reportId: report.id,
      requestId: null,
      phase: null,
      relatedCount: 0,
      relatedExamIds: [],
    });
  });

  // ── Segundas opiniões (marcos que já ocorreram) ──────────
  secondOpinions
    .filter((so) => so.patientId === patientId)
    .forEach((so) => {
      const hasReview =
        so.status === "Em Análise" || so.status === "Parecer Emitido" || so.status === "Concluído";
      const hasOpinion = Boolean(so.parecer);

      events.push(secondOpinionEvent(so.id, "requested", so.createdAt, so.specialty));
      if (hasReview) {
        events.push(secondOpinionEvent(so.id, "inReview", so.createdAt, so.specialty));
      }
      if (hasOpinion) {
        events.push(secondOpinionEvent(so.id, "opinionIssued", so.parecerDate ?? so.createdAt, so.specialty));
      }
    });

  return { events };
}

function secondOpinionEvent(
  requestId: string,
  phase: SecondOpinionPhase,
  date: string,
  specialty: string
): ClinicalTimelineEvent {
  return {
    id: `secondOpinion:${requestId}:${phase}`,
    category: "secondOpinion",
    date,
    rawType: null,
    titleKey: `patient.clinicalTimeline.event.so.${phase}`,
    detail: specialty,
    modality: null,
    modalityCode: null,
    laterality: null,
    thumbnailUrl: null,
    scanKind: "oct",
    scanSeed: 0,
    examId: null,
    reportId: null,
    requestId,
    phase,
    relatedCount: 0,
    relatedExamIds: [],
  };
}

/** Agrupa eventos do mesmo dia (mais recentes primeiro). */
export interface TimelineDayGroup {
  date: string;
  events: ClinicalTimelineEvent[];
}

export function groupTimelineByDay(events: ClinicalTimelineEvent[]): TimelineDayGroup[] {
  const groups = new Map<string, ClinicalTimelineEvent[]>();
  events.forEach((event) => {
    const day = event.date ? event.date.slice(0, 10) : "unknown";
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push(event);
  });

  return Array.from(groups.entries())
    .sort((a, b) => {
      if (a[0] === "unknown") return 1;
      if (b[0] === "unknown") return -1;
      return b[0].localeCompare(a[0]);
    })
    .map(([date, list]) => ({
      date,
      events: list
        .slice()
        .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")),
    }));
}