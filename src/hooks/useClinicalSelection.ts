import { useCallback, useMemo, useState } from "react";
import type { ClinicalSelectionItem, ClinicalSelectionStore } from "@/types/clinicalSelection";

/**
 * useClinicalSelection — store de seleção clínica reutilizável.
 *
 * Um único modelo (`selectedClinicalItems`) consumido por todo o workspace, em vez
 * de arrays independentes espalhados pelos componentes. Preserva a hierarquia
 * (Exam → Series → Image → Report) e expõe seletores derivados prontos para as
 * integrações futuras (Viewer, Comparação, RetiSync, Download, Print/PDF).
 */
export function useClinicalSelection(
  initialItems?: ClinicalSelectionItem[]
): ClinicalSelectionStore {
  const [map, setMap] = useState<Record<string, ClinicalSelectionItem>>(() => {
    const seed: Record<string, ClinicalSelectionItem> = {};
    (initialItems ?? []).forEach((it) => {
      if (it?.id) seed[it.id] = it;
    });
    return seed;
  });

  const items = useMemo(() => Object.values(map), [map]);

  const has = useCallback((id: string) => Boolean(map[id]), [map]);

  const hasExam = useCallback(
    (examId: string) => items.some((it) => it.examId === examId && it.type === "exam"),
    [items]
  );

  const add = useCallback((item: ClinicalSelectionItem) => {
    setMap((prev) => ({ ...prev, [item.id]: item }));
  }, []);

  const remove = useCallback((id: string) => {
    setMap((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const removeExam = useCallback((examId: string) => {
    setMap((prev) => {
      const next = { ...prev };
      Object.values(next).forEach((it) => {
        if (it.examId === examId) delete next[it.id];
      });
      return next;
    });
  }, []);

  const toggle = useCallback((item: ClinicalSelectionItem) => {
    setMap((prev) => {
      const next = { ...prev };
      if (next[item.id]) {
        delete next[item.id];
        return next;
      }
      // Selecionar um exame substitui qualquer seleção granular desse exame
      // (o exame como unidade engloba o conteúdo associado).
      if (item.type === "exam" && item.examId) {
        Object.values(next).forEach((it) => {
          if (it.examId === item.examId && it.id !== item.id) delete next[it.id];
        });
      }
      next[item.id] = item;
      return next;
    });
  }, []);

  const clear = useCallback(() => setMap({}), []);

  const allSelected = useCallback(
    (ids: string[]) => ids.length > 0 && ids.every((id) => Boolean(map[id])),
    [map]
  );

  const toggleAll = useCallback((targets: ClinicalSelectionItem[]) => {
    setMap((prev) => {
      const allOn = targets.length > 0 && targets.every((t) => Boolean(prev[t.id]));
      if (allOn) {
        const next = { ...prev };
        targets.forEach((t) => delete next[t.id]);
        return next;
      }
      const next = { ...prev };
      targets.forEach((t) => {
        if (!next[t.id]) next[t.id] = t;
      });
      return next;
    });
  }, []);

  const examIds = useMemo(
    () => Array.from(new Set(items.map((it) => it.examId).filter(Boolean) as string[])),
    [items]
  );
  const seriesIds = useMemo(
    () => items.filter((it) => it.type === "series").map((it) => it.seriesId).filter(Boolean) as string[],
    [items]
  );
  const imageIds = useMemo(
    () => items.filter((it) => it.type === "image").map((it) => it.imageId).filter(Boolean) as string[],
    [items]
  );
  const reportIds = useMemo(
    () => items.filter((it) => it.type === "report").map((it) => it.reportId).filter(Boolean) as string[],
    [items]
  );

  return {
    items,
    count: items.length,
    has,
    hasExam,
    toggle,
    add,
    remove,
    removeExam,
    clear,
    allSelected,
    toggleAll,
    examIds,
    seriesIds,
    imageIds,
    reportIds,
  };
}