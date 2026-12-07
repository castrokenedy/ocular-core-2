// Sprint 3.1A — Modelo de seleção clínica reutilizável.
//
// Ponto único de verdade para a seleção de conteúdo clínico dentro do prontuário.
// A MESMA seleção alimentará, no futuro: Viewer, Comparação, RetiSync,
// Vision Explorer, Segunda Opinião, Download e Print/PDF. Nesta sprint apenas o
// estado é preparado — nenhuma integração real é executada.

import type { ScanKind } from "@/types/examRecord";

export type ClinicalItemType = "exam" | "series" | "image" | "report";

/**
 * Um item selecionável do prontuário. Preserva a hierarquia (Exam → Series →
 * Image → Report) sem achatar o modelo de dados.
 */
export interface ClinicalSelectionItem {
  /** Chave única e estável de seleção, ex.: "exam:EX-SYN-000001". */
  id: string;
  type: ClinicalItemType;
  examId?: string | null;
  studyId?: string | null;
  seriesId?: string | null;
  imageId?: string | null;
  reportId?: string | null;
  /** Rótulo legível (nome do exame, descrição da série, etc.). */
  label: string;
  /** ISO-8601 quando disponível. */
  date?: string | null;
  laterality?: string | null;
  modality?: string | null;
  // --- Campos de apresentação (Sprint 3.1B) ------------------------------
  // Pass-through apenas para pré-visualização de drag, revisão de Segunda
  // Opinião e resumos. Nunca substituem o modelo de dados original.
  thumbnailUrl?: string | null;
  device?: string | null;
  scanKind?: ScanKind | null;
  scanSeed?: number | null;
  reportAvailable?: boolean | null;
  seriesCount?: number | null;
  imageCount?: number | null;
}

export interface ClinicalSelectionStore {
  items: ClinicalSelectionItem[];
  count: number;
  has: (id: string) => boolean;
  hasExam: (examId: string) => boolean;
  toggle: (item: ClinicalSelectionItem) => void;
  add: (item: ClinicalSelectionItem) => void;
  remove: (id: string) => void;
  /** Remove o exame e todo o conteúdo associado (séries/imagens/laudos). */
  removeExam: (examId: string) => void;
  clear: () => void;
  /** Se toda a lista informada já está selecionada. */
  allSelected: (ids: string[]) => boolean;
  /** Seleciona todos ou limpa (usado pela barra de seleção em massa). */
  toggleAll: (items: ClinicalSelectionItem[]) => void;
  // Seletores derivados — prontos para as integrações futuras.
  examIds: string[];
  seriesIds: string[];
  imageIds: string[];
  reportIds: string[];
}