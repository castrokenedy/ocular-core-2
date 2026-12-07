/**
 * Sprint 3.1A.2 — OCULAR Clinical Media Browser (view model).
 *
 * Adapter de FRONTEND que expande o view model de exames (UnifiedExamVm) em
 * "Clinical Media Objects" apresentáveis em galeria/timeline — sem tocar no
 * backend, no DICOM pipeline ou no modelo de dados original.
 *
 * A hierarquia clínica é preservada: Exam/Study → Series → Media Object. Um exame
 * NUNCA é assumido como uma única imagem, e um volume com centenas de instâncias
 * NÃO vira centenas de cards: geramos apenas objetos REPRESENTATIVOS.
 */
import type { ClinicalModality } from "@/types/imaging";
import type { ScanKind } from "@/types/examRecord";
import { getDemoMediaThumb, type DemoMediaThumbKind } from "@/mocks/synthetic/demoImaging";
import type { UnifiedExamVm } from "./examWorkspaceModel";

/** Família visual de um objeto clínico (rótulo via i18n). */
export type ClinicalMediaKind =
  | "bscan"
  | "cube"
  | "thicknessMap"
  | "enface"
  | "fundus"
  | "visualField"
  | "topography"
  | "angiography"
  | "biometry"
  | "anterior"
  | "document"
  | "report"
  | "image";

/** Origem técnica do objeto — prepara o futuro Export Center. */
export type ClinicalMediaSourceType =
  | "IMAGE"
  | "OCT"
  | "FUNDUS"
  | "VISUAL_FIELD"
  | "MAP"
  | "REPORT"
  | "DOCUMENT"
  | "OTHER";

export interface ClinicalMediaObject {
  /** Chave estável, ex.: "media:EX-SYN-000001:series:EX-SYN-000001-S1". */
  id: string;
  examId: string;
  studyId: string;
  seriesId: string | null;
  reportId: string | null;
  kind: ClinicalMediaKind;
  /** i18n key do rótulo do objeto. */
  labelKey: string;
  sourceType: ClinicalMediaSourceType;
  clinicalModality: ClinicalModality | null;
  modalityCode: string | null;
  laterality: string | null;
  acquisitionDate: string | null;
  device: string | null;
  thumbnailUrl: string | null;
  scanKind: ScanKind;
  scanSeed: number;
  reportAvailable: boolean;
  isReport: boolean;
  /** Thumbnail representativa do study/series (conceito representativeThumbnail). */
  representative: boolean;
  examTypeRaw: string;
  /** Variante visual do placeholder local (distingue Cube / B-Scan / Mapa / En Face). */
  mediaVariant?: string;
}

export interface MediaStudyGroup {
  examId: string;
  vm: UnifiedExamVm;
  objects: ClinicalMediaObject[];
}

export interface MediaDateGroup {
  /** YYYY-MM-DD (ou "unknown"). */
  date: string;
  studies: MediaStudyGroup[];
  /** Total de objetos do grupo. */
  count: number;
}

const SCAN_KIND_TO_MEDIA_KIND: Record<ScanKind, ClinicalMediaKind> = {
  oct: "bscan",
  fundus: "fundus",
  visual_field: "visualField",
  topography: "topography",
  anterior: "anterior",
};

const SCAN_KIND_TO_SOURCE: Record<ScanKind, ClinicalMediaSourceType> = {
  oct: "OCT",
  fundus: "FUNDUS",
  visual_field: "VISUAL_FIELD",
  topography: "MAP",
  anterior: "IMAGE",
};

/** Máximo de objetos de série representados por study (evita explosão de cards). */
const MAX_SERIES_OBJECTS = 6;

/**
 * Conjunto canônico de objetos DERIVADOS de um estudo OCT de mácula.
 *
 * Um único cubo OCT produz produtos visualmente DIFERENTES — o volume, cortes
 * de B-scan em posições distintas, o mapa de espessura e a visão en-face/IR —
 * de modo que os objetos do MESMO exame nunca pareçam cópias uns dos outros.
 * O rótulo de B-scan é intencionalmente reutilizado (termo técnico preservado
 * conforme i18n); a diferenciação é visual.
 */
interface OctMediaDef {
  key: string;
  kind: ClinicalMediaKind;
  labelKey: string;
  sourceType: ClinicalMediaSourceType;
  thumbKind: DemoMediaThumbKind;
  variant: string;
  scanKind: ScanKind;
}

const OCT_MEDIA_SET: OctMediaDef[] = [
  { key: "cube", kind: "cube", labelKey: "patient.unified.media.cube", sourceType: "OCT", thumbKind: "cube", variant: "cube", scanKind: "oct" },
  { key: "bscan", kind: "bscan", labelKey: "patient.unified.media.bscan", sourceType: "OCT", thumbKind: "bscan", variant: "octCentral", scanKind: "oct" },
  { key: "bscanOffset", kind: "bscan", labelKey: "patient.unified.media.bscan", sourceType: "OCT", thumbKind: "bscanOffset", variant: "octOffset", scanKind: "oct" },
  { key: "bscanRadial", kind: "bscan", labelKey: "patient.unified.media.bscan", sourceType: "OCT", thumbKind: "bscanRadial", variant: "octRadial", scanKind: "oct" },
  { key: "thicknessMap", kind: "thicknessMap", labelKey: "patient.unified.media.thicknessMap", sourceType: "MAP", thumbKind: "thicknessMap", variant: "map", scanKind: "topography" },
  { key: "enface", kind: "enface", labelKey: "patient.unified.media.enface", sourceType: "OCT", thumbKind: "enface", variant: "enface", scanKind: "oct" },
];

/**
 * Expande um exame em seus objetos clínicos representativos.
 * Não inventa diagnóstico; objetos derivados usam apenas o placeholder local já
 * existente (SyntheticScan) quando não há thumbnail real.
 */
export function buildMediaObjects(vm: UnifiedExamVm): ClinicalMediaObject[] {
  const objects: ClinicalMediaObject[] = [];
  const reportAvailable = vm.reportStatus !== "pending";
  const year = vm.performedAt ? new Date(vm.performedAt).getUTCFullYear() : 0;

  if (vm.clinicalModality === "OCT") {
    // Estudo OCT: conjunto de objetos derivados visualmente DISTINTOS, por olho.
    // Preserva a hierarquia Study → objetos e a lateralidade coerente (OD/OS).
    const eyes = Array.from(new Set(vm.series.map((s) => s.eye).filter(Boolean) as string[]));
    const targets = (eyes.length > 0 ? eyes : [vm.eye]).slice(0, 2);
    const list = targets.length > 0 ? targets : [null];
    list.forEach((eye, eyeIndex) => {
      const eyeKey = eye === "OS" ? "OS" : "OD";
      OCT_MEDIA_SET.forEach((def, i) => {
        const thumb = getDemoMediaThumb(
          vm.patientId,
          vm.modalityCode ?? "OCT",
          eyeKey,
          def.thumbKind,
          year
        );
        objects.push({
          id: `media:${vm.id}:${def.key}:${eye ?? eyeIndex}`,
          examId: vm.id,
          studyId: vm.id,
          seriesId: null,
          reportId: null,
          kind: def.kind,
          labelKey: def.labelKey,
          sourceType: def.sourceType,
          clinicalModality: vm.clinicalModality,
          modalityCode: vm.modalityCode,
          laterality: eye,
          acquisitionDate: vm.performedAt,
          device: vm.device,
          thumbnailUrl: thumb,
          scanKind: def.scanKind,
          scanSeed: vm.scanSeed + i * 137 + eyeIndex * 911,
          reportAvailable,
          isReport: false,
          representative: i === 0,
          examTypeRaw: vm.type,
          mediaVariant: def.variant,
        });
      });
    });
  } else {
    // Demais modalidades: um objeto representativo por série (comportamento atual).
    const seriesObjects = vm.series.slice(0, MAX_SERIES_OBJECTS).map((s, i) => {
      const kind = SCAN_KIND_TO_MEDIA_KIND[s.scanKind] ?? "image";
      return {
        id: `media:${vm.id}:series:${s.id}`,
        examId: vm.id,
        studyId: vm.id,
        seriesId: s.id,
        reportId: null,
        kind,
        labelKey: `patient.unified.media.${kind}`,
        sourceType: SCAN_KIND_TO_SOURCE[s.scanKind] ?? "OTHER",
        clinicalModality: vm.clinicalModality,
        modalityCode: s.modalityCode ?? vm.modalityCode,
        laterality: s.eye ?? vm.eye,
        acquisitionDate: vm.performedAt,
        device: vm.device,
        thumbnailUrl: s.image?.url ?? (i === 0 ? vm.thumbnailUrl : null),
        scanKind: s.scanKind,
        scanSeed: s.scanSeed,
        reportAvailable,
        isReport: false,
        representative: i === 0,
        examTypeRaw: vm.type,
      } satisfies ClinicalMediaObject;
    });
    objects.push(...seriesObjects);
  }

  // Documento associado (ex.: exame do segmento anterior).
  if (vm.clinicalModality === "DOCUMENT") {
    objects.push({
      id: `media:${vm.id}:document`,
      examId: vm.id,
      studyId: vm.id,
      seriesId: null,
      reportId: vm.reportId,
      kind: "document",
      labelKey: "patient.unified.media.document",
      sourceType: "DOCUMENT",
      clinicalModality: vm.clinicalModality,
      modalityCode: vm.modalityCode,
      laterality: vm.eye,
      acquisitionDate: vm.performedAt,
      device: vm.device,
      thumbnailUrl: null,
      scanKind: vm.scanKind,
      scanSeed: vm.scanSeed,
      reportAvailable,
      isReport: false,
      representative: false,
      examTypeRaw: vm.type,
    });
  }

  // Laudo — conteúdo associado ao estudo (entrega ao paciente no futuro).
  if (reportAvailable) {
    objects.push({
      id: `media:${vm.id}:report`,
      examId: vm.id,
      studyId: vm.id,
      seriesId: null,
      reportId: vm.reportId,
      kind: "report",
      labelKey: "patient.unified.media.report",
      sourceType: "REPORT",
      clinicalModality: vm.clinicalModality,
      modalityCode: vm.modalityCode,
      laterality: vm.eye,
      acquisitionDate: vm.performedAt,
      device: vm.device,
      thumbnailUrl: null,
      scanKind: vm.scanKind,
      scanSeed: vm.scanSeed,
      reportAvailable,
      isReport: true,
      representative: false,
      examTypeRaw: vm.type,
    });
  }

  return objects;
}

/** Agrupa os exames (já filtrados/ordenados) por data de aquisição → study → objetos. */
export function groupMediaByDate(vms: UnifiedExamVm[]): MediaDateGroup[] {
  const groups = new Map<string, MediaDateGroup>();
  vms.forEach((vm) => {
    const date = vm.performedAt ? vm.performedAt.slice(0, 10) : "unknown";
    const objects = buildMediaObjects(vm);
    let group = groups.get(date);
    if (!group) {
      group = { date, studies: [], count: 0 };
      groups.set(date, group);
    }
    group.studies.push({ examId: vm.id, vm, objects });
    group.count += objects.length;
  });
  return Array.from(groups.values());
}

// ─────────────────────────────────────────────────────────────
// Clinical History Matrix — DATA × MODALIDADE
// ─────────────────────────────────────────────────────────────

/** Colunas canônicas suportadas pela matriz (apenas as presentes são exibidas). */
export const MATRIX_MODALITIES: ClinicalModality[] = [
  "OCT",
  "FUNDUS",
  "VISUAL_FIELD",
  "BIOMETRY",
  "ANGIOGRAPHY",
  "TOPOGRAPHY",
  "TOMOGRAPHY",
  "DOCUMENT",
];

export interface HistoryMatrixRow {
  date: string;
  cells: Partial<Record<ClinicalModality, boolean>>;
  examIds: string[];
}

export interface HistoryMatrix {
  columns: ClinicalModality[];
  rows: HistoryMatrixRow[];
}

export function buildHistoryMatrix(vms: UnifiedExamVm[]): HistoryMatrix {
  const present = new Set<ClinicalModality>();
  const byDate = new Map<string, HistoryMatrixRow>();

  vms.forEach((vm) => {
    const date = vm.performedAt ? vm.performedAt.slice(0, 10) : null;
    if (!date) return;
    let row = byDate.get(date);
    if (!row) {
      row = { date, cells: {}, examIds: [] };
      byDate.set(date, row);
    }
    row.examIds.push(vm.id);
    if (vm.clinicalModality) {
      present.add(vm.clinicalModality);
      row.cells[vm.clinicalModality] = true;
    }
  });

  const columns = MATRIX_MODALITIES.filter((m) => present.has(m));
  const rows = Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
  return { columns, rows };
}

/** Agrupa exames por ano (timeline longitudinal). */
export interface TimelineYearGroup {
  year: string;
  dates: { date: string; vms: UnifiedExamVm[] }[];
}

export function groupByYear(vms: UnifiedExamVm[]): TimelineYearGroup[] {
  const years = new Map<string, Map<string, UnifiedExamVm[]>>();
  vms.forEach((vm) => {
    if (!vm.performedAt) return;
    const iso = vm.performedAt.slice(0, 10);
    const year = iso.slice(0, 4);
    if (!years.has(year)) years.set(year, new Map());
    const dateMap = years.get(year)!;
    if (!dateMap.has(iso)) dateMap.set(iso, []);
    dateMap.get(iso)!.push(vm);
  });
  return Array.from(years.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, dateMap]) => ({
      year,
      dates: Array.from(dateMap.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([date, list]) => ({ date, vms: list })),
    }));
}