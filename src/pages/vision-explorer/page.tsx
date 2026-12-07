import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import AnatomyControls from "@/pages/vision-explorer/components/AnatomyControls";
import RegionInspector from "@/pages/vision-explorer/components/RegionInspector";
import LongitudinalTimeline from "@/pages/vision-explorer/components/LongitudinalTimeline";
import WorkflowBar from "@/pages/vision-explorer/components/WorkflowBar";
import ViewportBoundary from "@/pages/vision-explorer/components/ViewportBoundary";
import {
  DEFAULT_INPUTS,
  type LayerOpacityState,
  type LayerState,
} from "@/pages/vision-explorer/lib/retinaScene";
import {
  DEFAULT_STUDY_INDEX,
  levelForStructure,
  TIMELINE,
  type AnatomyLayerId,
  type Eye,
  type NavLevel,
  type RegionId,
  type StructureId,
  type ViewMode,
} from "@/pages/vision-explorer/lib/anatomy";

const RetinalViewport = lazy(() => import("@/pages/vision-explorer/components/RetinalViewport"));

const VIEW_MODE: ViewMode = "anatomical";

function ViewportSkeleton() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-lg border border-[#42d2e1]/15 bg-[#020a0f]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#13d8e8]/30 border-t-[#13d8e8]" />
      <p className="text-xs font-medium tracking-wide text-[#8faab5]">{t("vision.viewport.loading")}</p>
    </div>
  );
}

const cloneLayers = (): LayerState => ({ ...DEFAULT_INPUTS.layers });
const cloneOpacity = (): LayerOpacityState => ({ ...DEFAULT_INPUTS.opacity });

/**
 * Navigation state machine of the Anatomical Journey Engine.
 *   wholeEye → cutaway (layers) → retina → macula → exploration
 * `applyLevel` keeps the THREE independent pieces of state in sync:
 *   - navigationLevel (level)
 *   - selectedStructure (selected)
 *   - selectedRetinalPoint (retinalPoint)
 */
const BACK_TARGET: Record<NavLevel, NavLevel> = {
  exploration: "macula",
  macula: "retina",
  fovea: "retina",
  retina: "cutaway",
  opticDisc: "cutaway",
  cutaway: "wholeEye",
  wholeEye: "wholeEye",
};

export default function VisionExplorerPage() {
  const { t } = useTranslation();
  // Explicit, centralised navigation state (never derived from a single field).
  const [level, setLevel] = useState<NavLevel>("wholeEye");
  const [selected, setSelected] = useState<StructureId | null>(null);
  const [retinalPoint, setRetinalPoint] = useState<RegionId | null>(null);
  const [eye, setEye] = useState<Eye>("OD");
  const [cutaway, setCutaway] = useState(false);
  const [layers, setLayers] = useState<LayerState>(cloneLayers);
  const [opacity, setOpacity] = useState<LayerOpacityState>(cloneOpacity);
  const [studyIndex, setStudyIndex] = useState(DEFAULT_STUDY_INDEX);
  const [resetNonce, setResetNonce] = useState(0);

  const study = TIMELINE[studyIndex];
  const aiOn = layers.aiOverlay;

  /** Central transition — sets level + the matching structure/retinal point. */
  const applyLevel = useCallback((next: NavLevel) => {
    setLevel(next);
    switch (next) {
      case "wholeEye":
        setSelected(null);
        setCutaway(false);
        setRetinalPoint(null);
        break;
      case "cutaway":
        setSelected(null);
        setCutaway(true);
        setRetinalPoint(null);
        break;
      case "retina":
        setSelected("retina");
        setCutaway(true);
        setRetinalPoint(null);
        break;
      case "macula":
        setSelected("macula");
        setCutaway(true);
        setRetinalPoint(null);
        break;
      case "opticDisc":
        setSelected("opticDisc");
        setCutaway(true);
        setRetinalPoint(null);
        break;
      case "fovea":
        setSelected("fovea");
        setCutaway(true);
        setRetinalPoint(null);
        break;
      case "exploration":
        setSelected("macula");
        setCutaway(true);
        setRetinalPoint("macula");
        break;
      default:
        break;
    }
  }, []);

  const toggleLayer = useCallback((key: keyof LayerState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleOpacity = useCallback((id: AnatomyLayerId, value: number) => {
    setOpacity((prev) => ({ ...prev, [id]: value }));
  }, []);

  const toggleAi = useCallback(() => {
    setLayers((prev) => ({ ...prev, aiOverlay: !prev.aiOverlay }));
  }, []);

  /** Selecting a structure (in the 3D model OR the layer list) drives the journey. */
  const handleSelect = useCallback((id: StructureId | null) => {
    if (!id) {
      setSelected(null);
      setRetinalPoint(null);
      setLevel((prev) => (prev === "wholeEye" ? "wholeEye" : "cutaway"));
      return;
    }
    setRetinalPoint(null);
    setSelected(id);
    const next = levelForStructure(id);
    if (next === "wholeEye") {
      // Outer structures keep us in the current shell (whole eye / layers).
      setLevel((prev) => (prev === "wholeEye" ? "wholeEye" : "cutaway"));
    } else {
      setCutaway(true);
      setLevel(next);
    }
  }, []);

  /** Anatomical cutaway toggle also promotes/demotes the Layers level. */
  const handleCutaway = useCallback(
    (value: boolean) => {
      setCutaway(value);
      if (value) {
        if (!selected) setLevel("cutaway");
      } else {
        setLevel((prev) => (prev === "cutaway" ? "wholeEye" : prev));
      }
    },
    [selected]
  );

  const goBack = useCallback(() => {
    applyLevel(BACK_TARGET[level]);
  }, [level, applyLevel]);

  /** RESET VISÃO — absolute: cancels the journey and restores the Whole Eye HOME. */
  const resetAll = useCallback(() => {
    setSelected(null);
    setRetinalPoint(null);
    setCutaway(false);
    setLevel("wholeEye");
    setEye("OD");
    setLayers(cloneLayers());
    setOpacity(cloneOpacity());
    setStudyIndex(DEFAULT_STUDY_INDEX);
    setResetNonce((n) => n + 1);
  }, []);

  const breadcrumbs = useMemo(() => {
    const items: { key: string; label: string }[] = [{ key: "eye", label: t("vision.breadcrumb.eye") }];
    if (level === "cutaway") {
      items.push({ key: "layers", label: t("vision.breadcrumb.layers") });
    }
    if (
      level === "retina" ||
      level === "opticDisc" ||
      level === "macula" ||
      level === "fovea" ||
      level === "exploration"
    ) {
      items.push({ key: "retina", label: t("vision.breadcrumb.retina") });
    }
    if (level === "opticDisc") items.push({ key: "disc", label: t("vision.breadcrumb.disc") });
    if (level === "macula" || level === "fovea" || level === "exploration") {
      items.push({ key: "macula", label: t("vision.breadcrumb.macula") });
    }
    if (level === "fovea") items.push({ key: "fovea", label: t("vision.breadcrumb.fovea") });
    if (level === "exploration") items.push({ key: "exploration", label: t("vision.breadcrumb.exploration") });
    return items;
  }, [level, t]);

  return (
    /* Viewport-first shell AND local theme isolation: the .vision-explorer-root
       breaks out of the global main padding, fills the whole area under the
       global header and stays DARK regardless of the global light/dark theme. */
    <div className="vision-explorer-root -mx-4 -my-6 flex min-h-[calc(100dvh-4rem)] flex-col md:-mx-6 lg:-mx-8 xl:h-[calc(100dvh-4rem)] xl:overflow-hidden">
      <div className="flex flex-col gap-2.5 p-2.5 md:p-3 xl:min-h-0 xl:flex-1">
        {/* Compact internal header */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-[#42d2e1]/15 bg-[#07151c] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#13d8e8]/40 bg-[#13d8e8]/10 text-[#13d8e8]">
              <i className="ri-eye-2-line text-xl" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.32em] text-[#0aa7b8]">OCULAR</p>
                <h1 className="font-heading text-base font-bold leading-none tracking-tight text-[#f3f8fa]">
                  {t("vision.header.title")}
                </h1>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-[#8faab5]">{t("vision.header.subtitle")}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-[#13d8e8]/40 bg-[#13d8e8]/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#7fe9f4]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#13d8e8]" aria-hidden="true" />
              {t("vision.badge.live")}
            </span>
            <span className="rounded-full border border-[#42d2e1]/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#8faab5]">
              {t("vision.badge.synthetic")}
            </span>
            <span
              title={t("vision.badge.patientHint")}
              className="hidden cursor-not-allowed items-center gap-1.5 rounded-full border border-[#42d2e1]/12 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#607985] md:flex"
            >
              <i className="ri-lock-line" aria-hidden="true" />
              {t("vision.badge.patient")}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={aiOn}
              onClick={toggleAi}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                aiOn
                  ? "border-[#13d8e8]/50 bg-[#13d8e8]/20 text-[#7fe9f4]"
                  : "border-[#42d2e1]/20 text-[#8faab5] hover:bg-white/5"
              }`}
            >
              <i className="ri-brain-line" aria-hidden="true" />
              {t("vision.ai.toggle")}
              <span className={`relative ml-0.5 h-3.5 w-6 rounded-full transition-colors ${aiOn ? "bg-[#13d8e8]" : "bg-white/20"}`}>
                <span
                  className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-[#020a0f] transition-transform ${
                    aiOn ? "translate-x-[12px]" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>
          </div>
        </header>

        {/* Compact breadcrumb + back/reset */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1">
          <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((crumb, index) => (
              <span key={crumb.key} className="flex items-center gap-1.5">
                {index > 0 && <i className="ri-arrow-right-s-line text-xs text-[#42d2e1]/40" aria-hidden="true" />}
                <span
                  className={`text-[11px] font-semibold uppercase tracking-wider ${
                    index === breadcrumbs.length - 1 ? "text-[#13d8e8]" : "text-[#607985]"
                  }`}
                >
                  {crumb.label}
                </span>
              </span>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {level !== "wholeEye" && (
              <button
                type="button"
                onClick={goBack}
                className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#42d2e1]/25 bg-[#0a1b23] px-2.5 py-1 text-[11px] font-semibold text-[#c3d4db] transition-colors hover:border-[#27dceb]/50 hover:text-[#f3f8fa]"
              >
                <i className="ri-arrow-left-line" aria-hidden="true" />
                {t("vision.nav.back")}
              </button>
            )}
            <button
              type="button"
              onClick={resetAll}
              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#42d2e1]/25 bg-[#0a1b23] px-2.5 py-1 text-[11px] font-semibold text-[#c3d4db] transition-colors hover:border-[#27dceb]/50 hover:text-[#f3f8fa]"
            >
              <i className="ri-restart-line" aria-hidden="true" />
              {t("vision.panel.reset")}
            </button>
          </div>
        </div>

        {/* Main workspace — the viewport owns every leftover pixel. */}
        <div className="grid grid-cols-1 gap-2.5 xl:min-h-0 xl:flex-1 xl:grid-cols-[clamp(240px,17vw,290px)_minmax(0,1fr)_clamp(260px,19vw,310px)]">
          <div className="order-2 min-h-0 xl:order-1">
            <AnatomyControls
              eye={eye}
              onEye={setEye}
              layers={layers}
              onToggleLayer={toggleLayer}
              opacity={opacity}
              onOpacity={handleOpacity}
              cutaway={cutaway}
              onCutaway={handleCutaway}
              selected={selected}
              onSelect={handleSelect}
            />
          </div>

          <div className="order-1 h-[460px] min-h-0 min-w-0 sm:h-[520px] xl:order-2 xl:h-full">
            <ViewportBoundary>
              <Suspense fallback={<ViewportSkeleton />}>
                <RetinalViewport
                  selected={selected}
                  cutaway={cutaway}
                  layers={layers}
                  opacity={opacity}
                  viewMode={VIEW_MODE}
                  eye={eye}
                  level={level}
                  studyLabel={study.label}
                  resetNonce={resetNonce}
                  onSelect={handleSelect}
                />
              </Suspense>
            </ViewportBoundary>
          </div>

          <div className="order-3 min-h-0 xl:order-3">
            <RegionInspector
              structure={selected}
              contextLevel={level}
              retinalPoint={retinalPoint}
              eye={eye}
              study={study}
              aiOn={aiOn}
              linkedCount={TIMELINE.length}
            />
          </div>
        </div>

        {/* Compact bottom workflow stepper */}
        <WorkflowBar level={level} onLevel={applyLevel} />

        {/* Compact longitudinal imaging timeline (preserved) */}
        <LongitudinalTimeline eye={eye} activeIndex={studyIndex} onSelect={setStudyIndex} />
      </div>
    </div>
  );
}