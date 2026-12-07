/**
 * Longitudinal Comparison — entry model (frontend only).
 *
 * Modelo de ENTRADA para o fluxo de comparação longitudinal. NÃO contém nenhum
 * algoritmo de registro/alinhamento nem reconstrução do RetiSync: apenas decide
 * se dois estudos são COMPATÍVEIS para comparação (modalidade + região +
 * lateralidade) e descreve o par baseline/follow-up para a UI.
 *
 * Reaproveita o mesmo view model do Clinical Media Browser (UnifiedExamVm) e os
 * eventos da Linha do Tempo, garantindo uma única lógica compartilhada.
 */
import { normalizeModality } from "@/lib/imagingModalities";
import type { ClinicalModality } from "@/types/imaging";
import type { ScanKind } from "@/types/examRecord";
import type { UnifiedExamVm } from "@/pages/patients/detail/components/unified/examWorkspaceModel";
import type { ClinicalTimelineEvent } from "@/pages/patients/detail/components/timeline/timelineModel";

export type CompareRole = "baseline" | "followUp";

/** Um estudo participante da comparação, com a assinatura de compatibilidade. */
export interface ComparisonEntry {
  examId: string;
  /** Tipo técnico do exame (rótulo local via examTypeLabel). */
  type: string;
  patientId: string | null;
  /** ISO-8601 da aquisição (ordena baseline/follow-up). */
  date: string | null;
  modality: ClinicalModality | null;
  modalityCode: string | null;
  laterality: string | null;
  /** Região anatômica derivada do tipo de exame (macula, opticNerve, …). */
  region: string;
  device: string | null;
  thumbnailUrl: string | null;
  scanKind: ScanKind;
  scanSeed: number;
  /** Chave de compatibilidade: modalidade :: região :: lateralidade. */
  key: string;
}

// ─────────────────────────────────────────────────────────────
// Região anatômica — derivada do tipo de exame (nunca inventada)
// ─────────────────────────────────────────────────────────────
const REGION_PATTERNS: Array<{ match: RegExp; region: string }> = [
  { match: /macular|m[aá]cula|macula/i, region: "macula" },
  { match: /optic\s*nerve|nervo\s*[oó]ptico|cfnr|rnfl|onp/i, region: "opticNerve" },
  { match: /ultra.?wide|\buwf\b/i, region: "widefield" },
  { match: /visual\s*field|campo\s*visual|perimetr|campimetr|\bvf\b/i, region: "field" },
  { match: /pachymetr|paquimetr/i, region: "pachymetry" },
  { match: /topograf|topography/i, region: "cornea" },
  { match: /anterior\s*segment|segmento\s*anterior/i, region: "anterior" },
  { match: /tomograf|tomography/i, region: "cornea" },
  { match: /angio/i, region: "angio" },
  { match: /biometr/i, region: "biometry" },
  { match: /fundus|retinograf|retina|fundo|color|\bcfp\b/i, region: "posterior" },
];

/** Região anatômica do estudo. Fallback: o próprio tipo normalizado. */
export function regionForExamType(raw: string | null | undefined): string {
  const value = (raw ?? "").trim();
  if (!value) return "generic";
  const found = REGION_PATTERNS.find((p) => p.match.test(value));
  return found?.region ?? value.toLowerCase();
}

function lateralityGroup(eye: string | null | undefined): string {
  const v = (eye ?? "").trim().toUpperCase();
  return v === "OD" || v === "OS" || v === "OU" ? v : "NA";
}

function modalityToken(modality: ClinicalModality | null, code: string | null): string {
  return modality ?? normalizeModality(code) ?? (code ? code.toUpperCase() : "NA");
}

/**
 * Dois estudos são compatíveis quando compartilham modalidade, região e
 * lateralidade. OU é considerado compatível com OD/OS (ambos os olhos); uma
 * lateralidade não informada é tratada como curinga, nunca como bloqueio
 * silencioso — a UI sempre informa quando não é possível comparar.
 */
export function comparisonKey(input: {
  modality: ClinicalModality | null;
  modalityCode: string | null;
  region: string;
  laterality: string | null;
}): string {
  const lat = lateralityGroup(input.laterality);
  const latKey = lat === "OU" ? "OU" : lat;
  return [modalityToken(input.modality, input.modalityCode), input.region, latKey].join("::");
}

/** Compatibilidade "clínica" (OU ↔ OD/OS, NA como curinga). */
export function entriesCompatible(a: ComparisonEntry, b: ComparisonEntry): boolean {
  if (a.examId === b.examId) return false;
  const [aMod, aReg] = a.key.split("::");
  const [bMod, bReg] = b.key.split("::");
  if (aMod !== bMod || aReg !== bReg) return false;

  const aLat = lateralityGroup(a.laterality);
  const bLat = lateralityGroup(b.laterality);
  if (aLat === "NA" || bLat === "NA") return true;
  if (aLat === bLat) return true;
  if (aLat === "OU" || bLat === "OU") return true;
  return false;
}

export function entryFromExamVm(vm: UnifiedExamVm): ComparisonEntry {
  const region = regionForExamType(vm.type);
  return {
    examId: vm.id,
    type: vm.type,
    patientId: vm.patientId,
    date: vm.performedAt,
    modality: vm.clinicalModality,
    modalityCode: vm.modalityCode,
    laterality: vm.eye,
    region,
    device: vm.device,
    thumbnailUrl: vm.thumbnailUrl,
    scanKind: vm.scanKind,
    scanSeed: vm.scanSeed,
    key: comparisonKey({
      modality: vm.clinicalModality,
      modalityCode: vm.modalityCode,
      region,
      laterality: vm.eye,
    }),
  };
}

/** Converte um evento da Linha do Tempo em entry — só estudos comparáveis. */
export function entryFromTimelineEvent(event: ClinicalTimelineEvent): ComparisonEntry | null {
  if (!event.examId) return null;
  if (event.category === "report" || event.category === "secondOpinion") return null;
  const region = regionForExamType(event.rawType ?? event.titleKey ?? "");
  return {
    examId: event.examId,
    type: event.rawType ?? "",
    patientId: null,
    date: event.date,
    modality: event.modality,
    modalityCode: event.modalityCode,
    laterality: event.laterality,
    region,
    device: event.detail,
    thumbnailUrl: event.thumbnailUrl,
    scanKind: event.scanKind,
    scanSeed: event.scanSeed,
    key: comparisonKey({
      modality: event.modality,
      modalityCode: event.modalityCode,
      region,
      laterality: event.laterality,
    }),
  };
}

/** Intervalo absoluto (dias) entre dois estudos selecionados. */
export function intervalDaysBetween(a: ComparisonEntry | null, b: ComparisonEntry | null): number | null {
  if (!a?.date || !b?.date) return null;
  const ta = new Date(a.date).getTime();
  const tb = new Date(b.date).getTime();
  if (Number.isNaN(ta) || Number.isNaN(tb)) return null;
  return Math.max(0, Math.round(Math.abs(tb - ta) / 86_400_000));
}