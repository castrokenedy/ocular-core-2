import { useCallback, useMemo, useState } from "react";
import {
  entriesCompatible,
  intervalDaysBetween,
  type CompareRole,
  type ComparisonEntry,
} from "./comparisonModel";

export type CompareSelectResult = "added" | "removed" | "replaced" | "incompatible";

/**
 * Store COMPARTILHADA do fluxo de comparação longitudinal.
 *
 * Uma única instância vive na página do paciente e alimenta tanto o Clinical
 * Media Browser quanto a Linha do Tempo — mesma lógica, mesma seleção. Guarda no
 * máximo dois estudos; BASELINE é sempre o mais antigo e FOLLOW-UP o mais
 * recente (ordenação por data), independentemente da ordem de seleção.
 */
export interface LongitudinalComparison {
  active: boolean;
  selected: ComparisonEntry[];
  baseline: ComparisonEntry | null;
  followUp: ComparisonEntry | null;
  ready: boolean;
  /** true quando a última tentativa foi incompatível (mensagem inline). */
  incompatible: boolean;
  intervalDays: number | null;
  roleOf: (examId: string) => CompareRole | null;
  isActiveExam: (examId: string) => boolean;
  enter: (seed?: ComparisonEntry[]) => void;
  exit: () => void;
  reset: () => void;
  toggle: (entry: ComparisonEntry) => CompareSelectResult;
  clearSlot: (role: CompareRole) => void;
}

function sortByDate(list: ComparisonEntry[]): ComparisonEntry[] {
  return list.slice().sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
}

export function useLongitudinalComparison(): LongitudinalComparison {
  const [active, setActive] = useState(false);
  const [selected, setSelected] = useState<ComparisonEntry[]>([]);
  const [incompatible, setIncompatible] = useState(false);

  const ordered = useMemo(() => sortByDate(selected), [selected]);
  const baseline = ordered[0] ?? null;
  const followUp = ordered[1] ?? null;

  const enter = useCallback((seed?: ComparisonEntry[]) => {
    setActive(true);
    setIncompatible(false);
    if (seed && seed.length) {
      const first = seed[0];
      const second = seed.slice(1).find((e) => entriesCompatible(first, e)) ?? null;
      setSelected(second ? [first, second] : [first]);
    }
  }, []);

  const exit = useCallback(() => {
    setActive(false);
    setSelected([]);
    setIncompatible(false);
  }, []);

  const reset = useCallback(() => {
    setSelected([]);
    setIncompatible(false);
  }, []);

  const toggle = useCallback(
    (entry: ComparisonEntry): CompareSelectResult => {
      if (selected.some((e) => e.examId === entry.examId)) {
        setSelected(selected.filter((e) => e.examId !== entry.examId));
        setIncompatible(false);
        return "removed";
      }
      if (selected.length === 0) {
        setSelected([entry]);
        setIncompatible(false);
        return "added";
      }
      const ord = sortByDate(selected);
      if (selected.length === 1) {
        if (entriesCompatible(ord[0], entry)) {
          setSelected([...selected, entry]);
          setIncompatible(false);
          return "added";
        }
        setIncompatible(true);
        return "incompatible";
      }
      // Já existem dois: mantém o baseline (mais antigo) e tenta trocar o follow-up.
      if (entriesCompatible(ord[0], entry)) {
        setSelected([ord[0], entry]);
        setIncompatible(false);
        return "replaced";
      }
      setIncompatible(true);
      return "incompatible";
    },
    [selected]
  );

  const clearSlot = useCallback(
    (role: CompareRole) => {
      const target = role === "baseline" ? baseline : followUp;
      if (!target) return;
      setSelected((prev) => prev.filter((e) => e.examId !== target.examId));
      setIncompatible(false);
    },
    [baseline, followUp]
  );

  const roleOf = useCallback(
    (examId: string): CompareRole | null => {
      if (baseline?.examId === examId) return "baseline";
      if (followUp?.examId === examId) return "followUp";
      return null;
    },
    [baseline, followUp]
  );

  const isActiveExam = useCallback(
    (examId: string) => selected.some((e) => e.examId === examId),
    [selected]
  );

  return {
    active,
    selected,
    baseline,
    followUp,
    ready: Boolean(baseline && followUp),
    incompatible,
    intervalDays: intervalDaysBetween(baseline, followUp),
    roleOf,
    isActiveExam,
    enter,
    exit,
    reset,
    toggle,
    clearSlot,
  };
}