import { getDemoAssets, MICHAEL_THOMPSON_ID } from "@/mocks/synthetic/demoImaging";

/**
 * OCULAR Vision Explorer — synthetic data layer.
 *
 * Everything in this module is DETERMINISTIC and DEMONSTRATIVE. It reuses the
 * already-approved synthetic ophthalmic assets (fundus + OCT) so the new
 * experimental module never introduces real patient data, never calls a clinical
 * endpoint and never duplicates assets. There is no backend, no DICOM and no
 * PHI anywhere in this feature.
 */

export type RegionId = "macula" | "fovea" | "opticDisc" | "vasculature" | "peripheral";
export type Eye = "OD" | "OS";
export type ViewMode = "surface" | "anatomical" | "clinical" | "aiOverlay";
export type ModalityCode = "FUNDUS" | "OCT";

export interface RegionDef {
  id: RegionId;
  /** Unit direction of the region on the retinal globe (posterior hemisphere). */
  dir: [number, number, number];
  /** Highlight accent (only for the viewport markers — medical, not neon). */
  accent: string;
  /** Modalities demonstratively associated with this region. */
  modalities: ModalityCode[];
  /** Deterministic illustrative "demo score" shown by Ocular AI. */
  score: number;
}

/**
 * Anatomical regions placed on the posterior inner surface of the globe. The
 * coordinates are direction vectors (normalized in the 3D scene), so the markers
 * stay spatially attached to the model when it rotates.
 */
export const REGIONS: RegionDef[] = [
  { id: "macula", dir: [0.06, 0.04, 0.99], accent: "#e6b24a", modalities: ["FUNDUS", "OCT"], score: 89 },
  { id: "fovea", dir: [0.05, 0.03, 1.0], accent: "#d98a2b", modalities: ["OCT"], score: 92 },
  { id: "opticDisc", dir: [-0.42, 0.16, 0.88], accent: "#bfe9d8", modalities: ["FUNDUS"], score: 87 },
  { id: "vasculature", dir: [0.28, -0.34, 0.9], accent: "#e0563f", modalities: ["FUNDUS"], score: 84 },
  { id: "peripheral", dir: [0.74, 0.5, 0.44], accent: "#3fd0c0", modalities: ["FUNDUS"], score: 78 },
];

export const REGION_IDS: RegionId[] = REGIONS.map((r) => r.id);

export function regionById(id: RegionId | null): RegionDef | null {
  if (!id) return null;
  return REGIONS.find((r) => r.id === id) ?? null;
}

export function regionScore(id: RegionId | null): number {
  return regionById(id)?.score ?? 80;
}

// ─────────────────────────────────────────────────────────────
// Posterior pole — spatial reference for the retina anatomy
// ─────────────────────────────────────────────────────────────

/**
 * The POSTERIOR POLE contains the optic disc, the macula and the fovea. It is the
 * spatial reference the Anatomical Journey Engine frames towards — a REGION of
 * the same globe, never a separate scene or a floating object.
 */
export const POSTERIOR_POLE_REGION: RegionId = "macula";

/**
 * Mirrors a posterior direction for the given laterality. On OS the whole
 * posterior composition mirrors in X (disc nasal ↔ temporal, macula opposite),
 * so every downstream feature (landmarks, vessels, probe, labels) shares the
 * SAME coordinate convention instead of inventing its own.
 */
export function mirrorDirForEye(
  dir: [number, number, number],
  eye: Eye
): [number, number, number] {
  return eye === "OS" ? [-dir[0], dir[1], dir[2]] : [dir[0], dir[1], dir[2]];
}

/**
 * PREPARATION FOR 2.3C — origin anchors for the future retinal vascular tree.
 * The four arcades emerge from the optic disc (superior/inferior × temporal/
 * nasal). No vessels are built here yet; this just fixes the shared origin frame
 * so 2.3C (and the spatial link) can consume it directly. Mirrored for OS.
 */
export type VascularAnchorId =
  | "superiorTemporalOrigin"
  | "inferiorTemporalOrigin"
  | "superiorNasalOrigin"
  | "inferiorNasalOrigin";

export interface VascularAnchor {
  id: VascularAnchorId;
  /** Unit direction on the retinal globe (posterior hemisphere). */
  dir: [number, number, number];
}

export function opticDiscVascularAnchors(eye: Eye = "OD"): VascularAnchor[] {
  // OD: disc nasal on −X, temporal on +X. OS mirrors in X through mirrorDirForEye.
  const base: { id: VascularAnchorId; dir: [number, number, number] }[] = [
    { id: "superiorTemporalOrigin", dir: [-0.3, 0.3, 0.9] },
    { id: "inferiorTemporalOrigin", dir: [-0.32, 0.02, 0.94] },
    { id: "superiorNasalOrigin", dir: [-0.52, 0.34, 0.78] },
    { id: "inferiorNasalOrigin", dir: [-0.54, 0.02, 0.84] },
  ];
  return base.map((a) => ({ id: a.id, dir: mirrorDirForEye(a.dir, eye) }));
}

// ─────────────────────────────────────────────────────────────
// Longitudinal timeline (synthetic)
// ─────────────────────────────────────────────────────────────

export interface TimelineStudy {
  id: string;
  /** Fixed demonstration label — dates are not translated. */
  label: string;
  year: number;
  /** Which asset of the year to pick (years with multiple curated frames). */
  assetIndex: number;
}

export const TIMELINE: TimelineStudy[] = [
  { id: "mar-2025", label: "MAR 2025", year: 2025, assetIndex: 0 },
  { id: "nov-2025", label: "NOV 2025", year: 2025, assetIndex: 1 },
  { id: "oct-2026", label: "OCT 2026", year: 2026, assetIndex: 0 },
];

export const DEFAULT_STUDY_INDEX = TIMELINE.length - 1;

export interface ResolvedImaging {
  fundus: string | null;
  oct: string | null;
}

function pick(list: string[], index: number): string | null {
  if (!list.length) return null;
  return list[index % list.length] ?? list[0] ?? null;
}

/**
 * Resolves the demonstrative fundus + OCT frames for a given eye and timeline
 * study by reusing the curated synthetic assets. No network call is made beyond
 * the standard asset CDN already used elsewhere in Demo Mode.
 */
export function resolveImaging(eye: Eye, study: TimelineStudy): ResolvedImaging {
  const fundus = getDemoAssets(MICHAEL_THOMPSON_ID, "FUNDUS", eye, study.year) ?? [];
  const oct = getDemoAssets(MICHAEL_THOMPSON_ID, "OCT", eye, study.year) ?? [];
  return {
    fundus: pick(fundus, study.assetIndex),
    oct: pick(oct, study.assetIndex),
  };
}

/** Human-readable modality list for the inspector "Imaging" row. */
export function regionModalityKeys(id: RegionId | null): string[] {
  const region = regionById(id);
  if (!region) return [];
  return region.modalities.map((m) => (m === "OCT" ? "vision.modality.oct" : "vision.modality.fundus"));
}

/**
 * Normalized, DEMONSTRATIVE retinal coordinates.
 *
 * The reference frame is centred on the macula (≈ +Z in the scene), so X grows
 * to the temporal side and Y grows upward. These values are purely illustrative
 * for the prototype — they are NOT clinically validated measurements.
 */
export interface RetinalPosition {
  x: number;
  y: number;
}

function clampUnit(v: number): number {
  return Math.max(-1, Math.min(1, v));
}

export function normalizeRetinalPosition(x: number, y: number, z: number): RetinalPosition {
  const len = Math.hypot(x, y, z) || 1;
  return {
    x: Number(clampUnit((x / len) * 1.6).toFixed(2)),
    y: Number(clampUnit((y / len) * 1.6).toFixed(2)),
  };
}

/**
 * Classifies an arbitrary point on the retinal surface into its nearest
 * demonstrative region. The fovea is intentionally excluded so that the small
 * macular centre still resolves to the "macula" region (`Macular Area`).
 */
export function classifyDirection(x: number, y: number, z: number): RegionId {
  const candidates: { id: RegionId; dir: [number, number, number] }[] = [
    { id: "macula", dir: [0.06, 0.04, 0.99] },
    { id: "opticDisc", dir: [-0.42, 0.16, 0.88] },
    { id: "vasculature", dir: [0.28, -0.34, 0.9] },
    { id: "peripheral", dir: [0.74, 0.5, 0.44] },
  ];
  const len = Math.hypot(x, y, z) || 1;
  const nx = x / len;
  const ny = y / len;
  const nz = z / len;
  let best: RegionId = "macula";
  let bestDot = -Infinity;
  candidates.forEach((c) => {
    const dl = Math.hypot(c.dir[0], c.dir[1], c.dir[2]) || 1;
    const dot = (nx * c.dir[0] + ny * c.dir[1] + nz * c.dir[2]) / dl;
    if (dot > bestDot) {
      bestDot = dot;
      best = c.id;
    }
  });
  return best;
}

// ─────────────────────────────────────────────────────────────
// Vision Explorer 2.0 — anatomy layers + hierarchical navigation
// ─────────────────────────────────────────────────────────────

/** Toggleable anatomical structures of the whole-eye model. */
export type AnatomyLayerId =
  | "sclera"
  | "choroid"
  | "retina"
  | "vitreous"
  | "lens"
  | "iris"
  | "cornea"
  | "vasculature"
  | "opticNerve";

/** Anything selectable in the explorer: an anatomical layer OR a retinal region. */
export type StructureId = AnatomyLayerId | RegionId;

export interface AnatomyLayerDef {
  id: AnatomyLayerId;
  icon: string;
  /** Initial opacity (0..100). */
  defaultOpacity: number;
  /** True when the structure sits INSIDE the globe (needs a see-through shell). */
  inner: boolean;
}

export const ANATOMY_LAYERS: AnatomyLayerDef[] = [
  { id: "sclera", icon: "ri-eye-line", defaultOpacity: 100, inner: false },
  { id: "choroid", icon: "ri-contrast-drop-line", defaultOpacity: 100, inner: true },
  { id: "retina", icon: "ri-contrast-drop-2-line", defaultOpacity: 100, inner: true },
  { id: "vitreous", icon: "ri-water-flash-line", defaultOpacity: 60, inner: true },
  { id: "lens", icon: "ri-focus-2-line", defaultOpacity: 85, inner: true },
  { id: "iris", icon: "ri-loader-4-line", defaultOpacity: 100, inner: false },
  { id: "cornea", icon: "ri-blur-off-line", defaultOpacity: 100, inner: false },
  { id: "vasculature", icon: "ri-flow-chart", defaultOpacity: 100, inner: true },
  { id: "opticNerve", icon: "ri-git-branch-line", defaultOpacity: 100, inner: false },
];

/** Structures whose material supports a live opacity slider. */
export const OPACITY_LAYERS: AnatomyLayerId[] = ["sclera", "choroid", "vitreous", "lens", "iris", "cornea"];

/**
 * Hierarchical navigation levels of the explorer. This is the ANATOMICAL JOURNEY
 * ENGINE state — conceptually independent from the selected structure and the
 * selected retinal point:
 *
 *   whole-eye → layers (cutaway) → retina → macula → exploration
 *
 * `opticDisc` / `fovea` are extra in-globe destinations reachable directly from
 * the model/inspector without forcing the linear journey.
 */
export type NavLevel = "wholeEye" | "cutaway" | "retina" | "macula" | "opticDisc" | "fovea" | "exploration";

/** Camera rig presets of the journey (position + behaviour per level). */
export type CameraPreset =
  | "WHOLE_EYE_HOME"
  | "LAYERS_VIEW"
  | "RETINA_ENTRY"
  | "RETINA_INTERIOR"
  | "MACULA_FOCUS"
  | "EXPLORATION_POINT";

export function cameraPresetFor(level: NavLevel): CameraPreset {
  switch (level) {
    case "cutaway":
      return "LAYERS_VIEW";
    case "retina":
    case "opticDisc":
      return "RETINA_INTERIOR";
    case "macula":
      return "MACULA_FOCUS";
    case "fovea":
      return "MACULA_FOCUS";
    case "exploration":
      return "EXPLORATION_POINT";
    default:
      return "WHOLE_EYE_HOME";
  }
}

export interface WorkflowStep {
  id: string;
  icon: string;
  level: NavLevel;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  { id: "wholeEye", icon: "ri-eye-line", level: "wholeEye" },
  { id: "layers", icon: "ri-stack-line", level: "cutaway" },
  { id: "retina", icon: "ri-contrast-drop-2-line", level: "retina" },
  { id: "macula", icon: "ri-focus-3-line", level: "macula" },
  { id: "explore", icon: "ri-crosshair-2-line", level: "exploration" },
];

/** Maps any hierarchical level onto its workflow step index (0..4). */
export function stepIndexForLevel(level: NavLevel): number {
  switch (level) {
    case "cutaway":
      return 1;
    case "retina":
    case "opticDisc":
      return 2;
    case "macula":
    case "fovea":
      return 3;
    case "exploration":
      return 4;
    default:
      return 0;
  }
}

const LAYER_ID_SET = new Set<string>(ANATOMY_LAYERS.map((l) => l.id));

export function isAnatomyLayer(id: StructureId | null): id is AnatomyLayerId {
  return Boolean(id) && LAYER_ID_SET.has(id as string);
}

/** Conceptually maps a selection to its hierarchical navigation level. */
export function levelForStructure(id: StructureId | null): NavLevel {
  if (!id) return "wholeEye";
  if (id === "macula") return "macula";
  if (id === "fovea") return "fovea";
  if (id === "opticDisc") return "opticDisc";
  if (id === "retina" || id === "peripheral" || id === "vasculature") return "retina";
  return "wholeEye";
}