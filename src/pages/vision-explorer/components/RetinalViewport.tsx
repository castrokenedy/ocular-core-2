import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useTranslation } from "react-i18next";
import {
  RetinalSceneManager,
  type LayerOpacityState,
  type LayerState,
} from "@/pages/vision-explorer/lib/retinaScene";
import { isAnatomyLayer } from "@/pages/vision-explorer/lib/anatomy";
import type { Eye, NavLevel, RegionId, StructureId, ViewMode } from "@/pages/vision-explorer/lib/anatomy";

interface RetinalViewportProps {
  selected: StructureId | null;
  cutaway: boolean;
  layers: LayerState;
  opacity: LayerOpacityState;
  viewMode: ViewMode;
  eye: Eye;
  /** Hierarchical navigation level — drives the cinematic camera moves. */
  level: NavLevel;
  studyLabel: string;
  /** Bumped by the page to force the camera back to the Whole Eye HOME. */
  resetNonce: number;
  onSelect: (id: StructureId | null) => void;
}

const LABEL_IDS: StructureId[] = [
  "cornea",
  "iris",
  "lens",
  "vitreous",
  "retina",
  "macula",
  "fovea",
  "opticDisc",
  "sclera",
  "opticNerve",
];

const REGION_LABELS = new Set<string>(["macula", "fovea", "opticDisc", "peripheral", "vasculature"]);

/**
 * LABELS PROGRESSIVOS — each journey level shows only the labels that matter,
 * keeping the viewport clean (Whole Eye focuses on the outer shell, the deeper
 * levels reveal the fundus landmarks).
 */
function labelsForLevel(level: NavLevel): StructureId[] {
  switch (level) {
    case "wholeEye":
      // Keep the outer shell clean — only the two essential anterior/posterior
      // landmarks are labelled; the rest appear as you move deeper into the eye.
      return ["cornea", "opticNerve"];
    case "cutaway":
      return ["cornea", "iris", "lens", "vitreous", "retina", "opticDisc", "opticNerve"];
    case "retina":
    case "opticDisc":
      return ["opticDisc", "macula"];
    case "macula":
    case "fovea":
    case "exploration":
      return ["macula", "fovea"];
    default:
      return [];
  }
}

export default function RetinalViewport({
  selected,
  cutaway,
  layers,
  opacity,
  viewMode,
  eye,
  level,
  studyLabel,
  resetNonce,
  onSelect,
}: RetinalViewportProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<RetinalSceneManager | null>(null);
  const hoverRef = useRef<StructureId | null>(null);
  const coordRef = useRef<HTMLSpanElement>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const visibleLabelsRef = useRef<Set<StructureId>>(new Set());
  const downRef = useRef<{ x: number; y: number; t: number }>({ x: 0, y: 0, t: 0 });

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  // Build / teardown the 3D engine.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let manager: RetinalSceneManager | null = null;
    try {
      manager = new RetinalSceneManager(container);
    } catch {
      setFailed(true);
      return undefined;
    }
    managerRef.current = manager;

    let raf = 0;
    let started = false;
    const loop = () => {
      manager?.render();
      if (!started) {
        started = true;
        setReady(true);
      }
      if (coordRef.current) coordRef.current.textContent = manager ? manager.getReadout() : "";
      const labels = manager ? manager.getStructureLabelPositions() : [];
      const allowed = visibleLabelsRef.current;
      // DETERMINISTIC LABEL PLACEMENT (Sprint 2.3D): iterate in PRIORITY order
      // (the order declared by labelsForLevel) and greedily keep the first label
      // that does not overlap an already-placed one. Lower-priority labels are
      // simply hidden — no complex layout engine, no jitter, same result every
      // frame so labels never flicker or accumulate.
      const shown = new Set<StructureId>();
      const placed: { left: number; top: number; right: number; bottom: number }[] = [];
      allowed.forEach((id) => {
        const el = labelRefs.current[id];
        if (!el) return;
        const lp = labels.find((l) => l.id === id);
        if (!lp || lp.behind) return;
        const w = el.offsetWidth || 64;
        const h = el.offsetHeight || 16;
        const cx = lp.x;
        const cy = lp.y - 26;
        const pad = 7;
        const box = {
          left: cx - w / 2 - pad,
          top: cy - h / 2 - pad,
          right: cx + w / 2 + pad,
          bottom: cy + h / 2 + pad,
        };
        const collides = placed.some(
          (b) => box.left < b.right && box.right > b.left && box.top < b.bottom && box.bottom > b.top
        );
        if (collides) return;
        placed.push(box);
        shown.add(id);
        el.style.opacity = "1";
        el.style.transform = `translate(-50%,-50%) translate(${cx}px, ${cy}px)`;
      });
      LABEL_IDS.forEach((id) => {
        const el = labelRefs.current[id];
        if (!el) return;
        if (!shown.has(id)) el.style.opacity = "0";
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const observer = new ResizeObserver(() => manager?.resize());
    observer.observe(container);

    const onFullscreen = () => setFullscreen(document.fullscreenElement === container);
    document.addEventListener("fullscreenchange", onFullscreen);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("fullscreenchange", onFullscreen);
      manager?.dispose();
      managerRef.current = null;
    };
  }, []);

  // Push scene state to the engine.
  useEffect(() => {
    managerRef.current?.setInputs({ selected, cutaway, layers, opacity, viewMode, eye, hovered: hoverRef.current });
  }, [selected, cutaway, layers, opacity, viewMode, eye]);

  // Progressive labels per journey level.
  useEffect(() => {
    visibleLabelsRef.current = new Set(labelsForLevel(level));
  }, [level]);

  // Hierarchical navigation → cinematic camera (Anatomical Journey Engine).
  // Whole Eye exits the globe; Layers keeps a gentle external framing; Retina /
  // Macula / Optic Disc / Fovea / Exploration fly the camera INSIDE (through the
  // vitreous) onto the matching camera-preset framing.
  const levelRef = useRef<NavLevel | null>(null);
  useEffect(() => {
    const manager = managerRef.current;
    if (!manager) return;
    if (levelRef.current === null) {
      levelRef.current = level;
      return; // skip initial mount (defaults to Whole Eye)
    }
    if (levelRef.current === level) return;
    levelRef.current = level;

    if (level === "wholeEye" || level === "cutaway") {
      manager.clearProbe();
      manager.setCameraMode("eye");
      return;
    }

    // Exploration lands on a demonstrative retinal point (macula).
    const region: RegionId | null =
      level === "macula" || level === "exploration"
        ? "macula"
        : level === "opticDisc"
          ? "opticDisc"
          : level === "fovea"
            ? "fovea"
            : null;

    if (!manager.isRetinalMode()) manager.setCameraMode("retinal", false, region);
    else if (region) manager.focusRegion(region);
    else manager.centerView();

    if (level === "exploration") manager.fixProbeAtRegion("macula");
    else manager.clearProbe();
  }, [level]);

  // Absolute camera reset requested by the page (skips the initial mount).
  const resetInitRef = useRef(true);
  useEffect(() => {
    if (resetInitRef.current) {
      resetInitRef.current = false;
      return;
    }
    managerRef.current?.resetView();
  }, [resetNonce]);
  const handlePointerMove = useCallback((event: ReactPointerEvent) => {
    const manager = managerRef.current;
    if (!manager) return;
    const id = manager.updateHover(event.clientX, event.clientY);
    if (id !== hoverRef.current) {
      hoverRef.current = id;
      manager.setInputs({ hovered: id });
    }
    const target = event.currentTarget as HTMLElement;
    target.style.cursor = id ? "pointer" : "grab";
  }, []);

  const handlePointerDown = useCallback((event: ReactPointerEvent) => {
    downRef.current = { x: event.clientX, y: event.clientY, t: Date.now() };
  }, []);

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent) => {
      const moved = Math.abs(event.clientX - downRef.current.x) + Math.abs(event.clientY - downRef.current.y);
      if (moved > 6 || Date.now() - downRef.current.t > 600) return;
      const manager = managerRef.current;
      if (!manager) return;
      const hit = manager.hitTest(event.clientX, event.clientY);
      // Clicking an anatomical hotspot glides the camera onto that structure.
      if (hit && isAnatomyLayer(hit)) manager.focusStructure(hit);
      onSelect(hit);
    },
    [onSelect]
  );

  const handleDoubleClick = useCallback((event: ReactMouseEvent) => {
    const manager = managerRef.current;
    if (!manager) return;
    const hit = manager.hitTest(event.clientX, event.clientY);
    if (!hit) manager.zoomBy(0.78);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement === container) void document.exitFullscreen();
    else void container.requestFullscreen?.();
  }, []);

  const controlButton = (icon: string, label: string, onClick: () => void, active = false) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex h-8 w-8 items-center justify-center rounded-md border border-[#42d2e1]/20 bg-[#020a0f]/70 backdrop-blur transition-colors ${
        active ? "text-[#020a0f] bg-[#13d8e8]" : "text-[#c3d4db] hover:bg-[#0a1b23] hover:text-[#f3f8fa]"
      }`}
    >
      <i className={`${icon} text-sm`} aria-hidden="true" />
    </button>
  );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg border border-[#42d2e1]/15 bg-[#020a0f]">
      {/* WebGL canvas mount */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        className="absolute inset-0"
      />

      {/* Scientific grid overlay */}
      {showGrid && (
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(39,220,235,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(39,220,235,0.45) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
          aria-hidden="true"
        />
      )}
      {/* Vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(circle at 50% 48%, transparent 42%, rgba(2,8,14,0.82) 100%)" }}
        aria-hidden="true"
      />

      {/* Structure HUD labels — positioned imperatively each frame */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {LABEL_IDS.map((id) => (
          <div
            key={id}
            ref={(el) => {
              labelRefs.current[id] = el;
            }}
            className="absolute left-0 top-0 whitespace-nowrap rounded border border-[#27dceb]/40 bg-[#020a0f]/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#7fe9f4] opacity-0 transition-opacity duration-150"
            style={{ transform: "translate(-50%,-50%)" }}
          >
            {t(REGION_LABELS.has(id) ? `vision.region.${id}` : `vision.layer.${id}`)}
          </div>
        ))}
      </div>

      {/* Loading */}
      {!ready && !failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#020a0f]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#13d8e8]/30 border-t-[#13d8e8]" />
          <p className="text-xs font-medium tracking-wide text-[#8faab5]">{t("vision.viewport.loading")}</p>
        </div>
      )}

      {/* WebGL fallback */}
      {failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#07151c] to-[#020a0f] px-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#13d8e8]/30 text-[#13d8e8]">
            <i className="ri-error-warning-line text-2xl" aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold text-[#f3f8fa]">{t("vision.viewport.failedTitle")}</p>
          <p className="max-w-sm text-xs leading-relaxed text-[#8faab5]">{t("vision.viewport.failedDesc")}</p>
        </div>
      )}

      {!failed && (
        <>
          {/* Header labels */}
          <div className="pointer-events-none absolute left-4 top-3">
            <p className="text-sm font-semibold tracking-tight text-[#f3f8fa]">{t("vision.viewport.title")}</p>
            <p className="text-[11px] text-[#8faab5]">{t("vision.viewport.subtitle")}</p>
          </div>

          {/* Status pills */}
          <div className="pointer-events-none absolute right-4 top-3 flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-[#13d8e8]/40 bg-[#020a0f]/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#7fe9f4]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#13d8e8]" aria-hidden="true" />
              {t("vision.viewport.live")}
            </span>
            <span className="rounded-full border border-[#42d2e1]/20 bg-[#020a0f]/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8faab5]">
              {t("vision.viewport.synthetic")}
            </span>
          </div>

          {/* Mode + selected structure chip */}
          <div className="pointer-events-none absolute left-4 top-16 flex flex-col items-start gap-2">
            <span className="rounded-md border border-[#42d2e1]/20 bg-[#020a0f]/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#8faab5]">
              {t(level === "wholeEye" || level === "cutaway" ? "vision.mode.eye" : "vision.mode.retinal")}
            </span>
            {selected ? (
              <span className="flex items-center gap-2 rounded-md border border-[#27dceb]/50 bg-[#020a0f]/80 px-2.5 py-1.5 text-xs font-semibold text-[#7fe9f4] backdrop-blur">
                <i className="ri-focus-3-line" aria-hidden="true" />
                {t(REGION_LABELS.has(selected) ? `vision.region.${selected}` : `vision.layer.${selected}`)}
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-[#c3d4db]">{eye}</span>
                <span className="text-[10px] font-medium text-[#607985]">{studyLabel}</span>
              </span>
            ) : (
              <span className="rounded-md border border-[#42d2e1]/20 bg-[#020a0f]/60 px-2.5 py-1.5 text-[11px] text-[#8faab5]">
                {t("vision.viewport.helpSelect")}
              </span>
            )}
          </div>

          {/* Control toolbar */}
          <div className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col gap-1.5">
            {controlButton("ri-refresh-line", t("vision.viewport.reset"), () => managerRef.current?.resetView())}
            {controlButton("ri-focus-3-line", t("vision.viewport.center"), () => managerRef.current?.centerView())}
            {controlButton("ri-add-line", t("vision.viewport.zoomIn"), () => managerRef.current?.zoomBy(0.85))}
            {controlButton("ri-subtract-line", t("vision.viewport.zoomOut"), () => managerRef.current?.zoomBy(1.18))}
            {controlButton(
              fullscreen ? "ri-fullscreen-exit-line" : "ri-fullscreen-line",
              fullscreen ? t("vision.viewport.exitFullscreen") : t("vision.viewport.fullscreen"),
              toggleFullscreen,
              fullscreen
            )}
          </div>

          {/* Scale indicator */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2">
            <span className="flex items-center gap-2 rounded border border-[#42d2e1]/20 bg-[#020a0f]/70 px-2.5 py-1 font-mono text-[10px] tracking-wide text-[#8faab5]">
              {t("vision.viewport.retinalView")} · 5 mm
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-[#607985]">
                {t("vision.viewport.demoScale")}
              </span>
            </span>
          </div>

          {/* Bottom-left help */}
          <div className="absolute bottom-3 left-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#8faab5]">
            <span className="flex items-center gap-1.5">
              <i className="ri-drag-move-2-line" aria-hidden="true" /> {t("vision.viewport.helpRotate")}
            </span>
            <span className="flex items-center gap-1.5">
              <i className="ri-zoom-in-line" aria-hidden="true" /> {t("vision.viewport.helpZoom")}
            </span>
            <span className="flex items-center gap-1.5">
              <i className="ri-cursor-line" aria-hidden="true" /> {t("vision.viewport.helpSelect")}
            </span>
          </div>

          {/* Bottom-right readout + grid toggle */}
          <div className="absolute bottom-3 right-4 flex items-center gap-2">
            <span
              ref={coordRef}
              className="rounded border border-[#42d2e1]/20 bg-[#020a0f]/70 px-2 py-1 font-mono text-[10px] tracking-wide text-[#7fe9f4]"
            >
              AZ —°  EL —°
            </span>
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              title={t("vision.viewport.grid")}
              aria-label={t("vision.viewport.grid")}
              className={`flex h-7 w-7 items-center justify-center rounded-md border border-[#42d2e1]/20 backdrop-blur transition-colors ${
                showGrid ? "bg-[#13d8e8]/20 text-[#7fe9f4]" : "bg-[#020a0f]/60 text-[#607985]"
              }`}
            >
              <i className="ri-grid-line text-xs" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}