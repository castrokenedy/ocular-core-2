import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { ClinicalSelectionItem } from "@/types/clinicalSelection";

/** Distância (px) que o ponteiro precisa percorrer antes de iniciar o drag. */
const DRAG_THRESHOLD = 6;

interface UseClinicalDragOptions {
  /** Disparado quando os itens são soltos sobre o alvo de Segunda Opinião. */
  onDropOnSecondOpinion: (items: ClinicalSelectionItem[]) => void;
}

export interface ClinicalDragController {
  /** true enquanto um payload está realmente sendo arrastado. */
  dragging: boolean;
  /** Itens que compõem o payload do drag atual. */
  items: ClinicalSelectionItem[];
  /** Id do item de origem (para reduzir a opacidade do card). */
  sourceId: string | null;
  /** true enquanto o ponteiro está sobre o alvo de Segunda Opinião. */
  overDropTarget: boolean;
  /** Inicia um drag a partir do ponteiro (ignora controles interativos). */
  startDrag: (e: ReactPointerEvent, items: ClinicalSelectionItem[], sourceId: string | null) => void;
  /** Registra o elemento que funciona como drop target de Segunda Opinião. */
  registerDropTarget: (el: HTMLElement | null) => void;
  /** Ref para o nó do preview (movido via transform, sem re-render por frame). */
  setPreviewNode: (node: HTMLElement | null) => void;
}

const INTERACTIVE_SELECTOR =
  "button, a, input, select, textarea, [role='checkbox'], [role='menuitem'], [data-no-drag]";

/**
 * useClinicalDrag — sistema de arraste clínico baseado em Pointer Events.
 *
 * Escolhido em vez do HTML5 Drag API porque dá controle total sobre: ignorar
 * controles interativos, cursor grab/grabbing, cancelamento por ESC, preview
 * customizado e — importante — ZERO `setState` por frame (o preview é movido
 * manipulando `transform` diretamente no nó do DOM). O estado React só muda em
 * transições (início, entrada/saída do alvo, fim), nunca durante o movimento.
 */
export function useClinicalDrag({ onDropOnSecondOpinion }: UseClinicalDragOptions): ClinicalDragController {
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState<ClinicalSelectionItem[]>([]);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [overDropTarget, setOverDropTarget] = useState(false);

  const armedRef = useRef<{ x: number; y: number; items: ClinicalSelectionItem[]; sourceId: string | null } | null>(null);
  const draggingRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const previewNodeRef = useRef<HTMLElement | null>(null);
  const dropTargetRef = useRef<HTMLElement | null>(null);
  const onDropRef = useRef(onDropOnSecondOpinion);
  onDropRef.current = onDropOnSecondOpinion;

  const movePreview = useCallback(() => {
    const node = previewNodeRef.current;
    if (!node) return;
    node.style.transform = `translate3d(${pointerRef.current.x + 16}px, ${pointerRef.current.y + 16}px, 0)`;
  }, []);

  const setPreviewNode = useCallback(
    (node: HTMLElement | null) => {
      previewNodeRef.current = node;
      if (node) movePreview();
    },
    [movePreview]
  );

  const hitTestDropTarget = useCallback((x: number, y: number): boolean => {
    const el = dropTargetRef.current;
    if (!el) return false;
    const r = el.getBoundingClientRect();
    // Área confortável: pequena folga evita exigir precisão de pixel.
    const pad = 12;
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }, []);

  const stopDrag = useCallback(() => {
    armedRef.current = null;
    draggingRef.current = false;
    setDragging(false);
    setItems([]);
    setSourceId(null);
    setOverDropTarget(false);
    if (typeof document !== "undefined") document.body.style.removeProperty("cursor");
  }, []);

  useEffect(() => {
    function onMove(e: PointerEvent) {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      const armed = armedRef.current;
      if (!armed) return;
      if (!draggingRef.current) {
        const dist = Math.hypot(e.clientX - armed.x, e.clientY - armed.y);
        if (dist < DRAG_THRESHOLD) return;
        draggingRef.current = true;
        setDragging(true);
        setItems(armed.items);
        setSourceId(armed.sourceId);
        if (typeof document !== "undefined") document.body.style.cursor = "grabbing";
      }
      movePreview();
      const over = hitTestDropTarget(e.clientX, e.clientY);
      setOverDropTarget((prev) => (prev === over ? prev : over));
    }

    function finish(e: PointerEvent) {
      const armed = armedRef.current;
      if (!armed) return;
      if (draggingRef.current) {
        const over = hitTestDropTarget(e.clientX, e.clientY);
        if (over) onDropRef.current(armed.items);
      }
      stopDrag();
    }

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && draggingRef.current) {
        // Cancela o drag mas PRESERVA a seleção.
        stopDrag();
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("keydown", onKey);
    };
  }, [hitTestDropTarget, movePreview, stopDrag]);

  const startDrag = useCallback(
    (e: ReactPointerEvent, payload: ClinicalSelectionItem[], srcId: string | null) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      // Controles interativos continuam clicáveis — nunca iniciam drag.
      if (target && target.closest(INTERACTIVE_SELECTOR)) return;
      if (!payload.length) return;
      pointerRef.current = { x: e.clientX, y: e.clientY };
      armedRef.current = { x: e.clientX, y: e.clientY, items: payload, sourceId: srcId };
    },
    []
  );

  const registerDropTarget = useCallback((el: HTMLElement | null) => {
    dropTargetRef.current = el;
  }, []);

  return { dragging, items, sourceId, overDropTarget, startDrag, registerDropTarget, setPreviewNode };
}