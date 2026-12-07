/**
 * Second Opinion Workspace — view model (frontend only).
 *
 * Reaproveita o Clinical Media Browser existente: expande os exames do paciente
 * em Clinical Media Objects (buildUnifiedExams + buildMediaObjects) e agrupa os
 * objetos selecionados em Date → Study → Objects, exatamente como a galeria.
 *
 * Nenhum dado clínico é inventado e o backend não é tocado.
 */
import {
  buildUnifiedExams,
  type UnifiedExamVm,
} from "@/pages/patients/detail/components/unified/examWorkspaceModel";
import {
  buildMediaObjects,
  type ClinicalMediaObject,
} from "@/pages/patients/detail/components/unified/clinicalMediaModel";
import type { Exam, ExamImage, Report } from "@/types/clinical";

export interface MediaIndex {
  vms: Map<string, UnifiedExamVm>;
  objectsByExam: Map<string, ClinicalMediaObject[]>;
  objectById: Map<string, ClinicalMediaObject>;
}

/** Indexa todos os objetos clínicos do paciente por exame. */
export function buildMediaIndex(exams: Exam[], images: ExamImage[], reports: Report[]): MediaIndex {
  const vms = new Map<string, UnifiedExamVm>();
  const objectsByExam = new Map<string, ClinicalMediaObject[]>();
  const objectById = new Map<string, ClinicalMediaObject>();

  buildUnifiedExams(exams, images, reports).forEach((vm) => {
    const objects = buildMediaObjects(vm);
    vms.set(vm.id, vm);
    objectsByExam.set(vm.id, objects);
    objects.forEach((o) => objectById.set(o.id, o));
  });

  return { vms, objectsByExam, objectById };
}

/** Expande ids de exame em ids de objetos clínicos (todos os objetos do estudo). */
export function expandExamIds(examIds: string[], index: MediaIndex): string[] {
  const ids: string[] = [];
  examIds.forEach((examId) => {
    (index.objectsByExam.get(examId) ?? []).forEach((o) => ids.push(o.id));
  });
  return Array.from(new Set(ids));
}

export interface ComposeStudyGroup {
  examId: string;
  vm: UnifiedExamVm;
  objects: ClinicalMediaObject[];
}

export interface ComposeDateGroup {
  date: string;
  studies: ComposeStudyGroup[];
  count: number;
}

/**
 * Agrupa os objetos selecionados por data de aquisição → estudo → objetos.
 * Datas mais recentes primeiro; a lateralidade (OD/OS) permanece no mesmo grupo.
 */
export function groupSelectedObjects(objectIds: string[], index: MediaIndex): ComposeDateGroup[] {
  const byDate = new Map<string, Map<string, ClinicalMediaObject[]>>();

  objectIds.forEach((id) => {
    const obj = index.objectById.get(id);
    if (!obj) return;
    const date = obj.acquisitionDate ? obj.acquisitionDate.slice(0, 10) : "unknown";
    if (!byDate.has(date)) byDate.set(date, new Map());
    const byExam = byDate.get(date)!;
    if (!byExam.has(obj.examId)) byExam.set(obj.examId, []);
    byExam.get(obj.examId)!.push(obj);
  });

  return Array.from(byDate.entries())
    .sort((a, b) => {
      if (a[0] === "unknown") return 1;
      if (b[0] === "unknown") return -1;
      return b[0].localeCompare(a[0]);
    })
    .map(([date, byExam]) => {
      const studies: ComposeStudyGroup[] = [];
      let count = 0;
      byExam.forEach((objects, examId) => {
        const vm = index.vms.get(examId);
        if (!vm) return;
        studies.push({ examId, vm, objects });
        count += objects.length;
      });
      studies.sort((a, b) => a.vm.type.localeCompare(b.vm.type));
      return { date, studies, count };
    });
}