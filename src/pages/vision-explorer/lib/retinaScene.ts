import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  classifyDirection,
  opticDiscVascularAnchors,
  REGIONS,
  type AnatomyLayerId,
  type Eye,
  type RegionDef,
  type RegionId,
  type StructureId,
  type ViewMode,
} from "./anatomy";
import {
  buildChoroid,
  buildCornea,
  buildIris,
  buildLens,
  buildLimbus,
  buildNerve,
  buildPupil,
  buildSclera,
  buildVitreous,
  mulberry32,
} from "./anatomyBuilders";
import { buildVascularTree } from "./vascularTree";
import {
  makeOpticDiscTexture,
  makeRetinaTexture,
  makeSoftBlobTexture,
  ORGANIC_PALETTE,
  TECH_PALETTE,
} from "./sceneTextures";

/**
 * RetinalSceneManager — the procedural 3D engine of the Vision Explorer.
 *
 * Framework-agnostic on purpose: React only constructs it, pushes state through
 * `setInputs()` and calls `render()` each animation frame. Everything is built
 * procedurally (no external 3D assets) so the module stays light and works
 * offline for the pitch.
 *
 * Two camera states drive the experience:
 *  - "eye"     → GLOBAL EYE VIEW, a stylized anatomical globe (sclera / cornea /
 *                iris / pupil / optic nerve) as context.
 *  - "retinal" → RETINAL EXPLORATION, the camera travels *inside* the globe so
 *                the concave fundus becomes the workspace (Retinal Navigator).
 */

export type CameraMode = "eye" | "retinal";

/** Independent visibility flags for every anatomical layer of the model. */
export interface LayerState {
  sclera: boolean;
  choroid: boolean;
  retina: boolean;
  vitreous: boolean;
  lens: boolean;
  iris: boolean;
  cornea: boolean;
  vasculature: boolean;
  opticNerve: boolean;
  landmarks: boolean;
  aiOverlay: boolean;
}

/** Live per-layer opacity (0..100) for the structures that support it. */
export interface LayerOpacityState {
  sclera: number;
  choroid: number;
  retina: number;
  vitreous: number;
  lens: number;
  iris: number;
  cornea: number;
}

export interface SceneInputs {
  cutaway: boolean;
  layers: LayerState;
  opacity: LayerOpacityState;
  viewMode: ViewMode;
  selected: StructureId | null;
  hovered: StructureId | null;
  cameraMode: CameraMode;
  eye: Eye;
}

export const DEFAULT_INPUTS: SceneInputs = {
  cutaway: false,
  layers: {
    sclera: true,
    choroid: true,
    retina: true,
    vitreous: true,
    lens: true,
    iris: true,
    cornea: true,
    vasculature: true,
    opticNerve: true,
    landmarks: true,
    aiOverlay: false,
  },
  opacity: { sclera: 100, choroid: 100, retina: 100, vitreous: 60, lens: 85, iris: 100, cornea: 100 },
  viewMode: "anatomical",
  selected: null,
  hovered: null,
  cameraMode: "eye",
  eye: "OD",
};

/** A fixed or hovering point on the retinal surface (DEMONSTRATIVE). */
export interface ProbePoint {
  /** Normalized demonstrative retinal coordinates (-1..1). */
  x: number;
  y: number;
  /** Classified demonstrative region under the probe. */
  regionId: RegionId;
}

const R_SHELL = 1.0;
const R_RETINA = 0.95;
// Whole-eye HOME distance — kept only as a FALLBACK seed. The live value is now
// derived by eyeFitDistance() from the model bounding radius + the viewport
// aspect, so the globe always fills ~65–78% of the limiting dimension and can
// never be clipped or pushed against the edges (Sprint 2.3D, responsive fit).
const EYE_DISTANCE = 3.05;
// Single authoritative bounding radius of the visual eye (globe + anterior
// cornea bulge) used by the responsive fit. The long optic-nerve tail recedes
// away from the camera and is intentionally excluded from the framing bound.
const EYE_BOUND_RADIUS = 1.16;
// Fraction of the limiting half-FOV the bounding sphere should occupy.
const EYE_FIT_COVERAGE = 0.78;

// ── Retinal Exploration camera space ─────────────────────────────────────────
// The camera lives INSIDE the globe (radius < R_RETINA) so the concave fundus
// fills the viewport. Distances are measured from the globe centre — which is
// always the OrbitControls target, so `distance(camera, target)` IS the radius.
// Because the camera looks across the vitreous at the OPPOSITE wall:
//   larger radius  → the fundus is further away → zoom OUT (wide overview)
//   smaller radius → the fundus is closer        → zoom IN  (macro patch)
// Explicit presets (RETINAL_OVERVIEW / RETINAL_EXPLORE / RETINAL_MACRO):
const RETINAL_MACRO = 0.3; // closest allowed (min radius) — RETINAL_MACRO
const RETINAL_OVERVIEW = 0.88; // widest allowed (max radius) — RETINAL_OVERVIEW
const RETINAL_CENTER = 0.62; // RETINAL_EXPLORE — CENTER composition
const RETINAL_MACULA = 0.35; // macula focus
const RETINAL_DISC = 0.37; // optic-disc focus
const RETINAL_FOVEA = 0.31; // fovea focus

// The camera lives INSIDE the globe, so dollying alone barely changes the framed
// area — the concave wall always fills the frustum (that made the old radial
// range feel "stuck"). Coupling the FIELD OF VIEW to the orbit radius turns the
// small radial range into a real, always-recoverable zoom:
//   radius RETINAL_MACRO    → FOV RETINAL_FOV_MACRO    (tight, closest)
//   radius RETINAL_OVERVIEW → FOV RETINAL_FOV_OVERVIEW (whole posterior pole)
const EYE_FOV = 40;
const RETINAL_FOV_OVERVIEW = 80;
const RETINAL_FOV_MACRO = 22;

// ── TAREFA 3 — Experimental Retinal Workspace (validation mode) ──────────────
// The open, concave surface is inspected with a plain CARTESIAN camera preset:
// the camera sits directly IN FRONT of the bowl, looking at its centre, with a
// FIXED 45° FOV. The old radial sphere presets are NOT used in this state.
const WORKSPACE_HOME = new THREE.Vector3(0, 0, 6.5);
const WORKSPACE_TARGET = new THREE.Vector3(0, 0, 0);
const WORKSPACE_FOV = 45;
const WORKSPACE_MIN = 2.6;
const WORKSPACE_MAX = 14;
const WORKSPACE_TILT = 0.4; // max polar deviation (radians) — cannot flip the surface
const WORKSPACE_YAW = 0.55; // max azimuth deviation (radians)

// ── TAREFA 4 — Retinal Workspace surface coordinate system (UV based) ────────
// The open surface is a subdivided plane (WORKSPACE_WIDTH x WORKSPACE_HEIGHT)
// deformed on Z into a gentle bowl. A SINGLE reusable helper maps normalized UV
// coordinates to a point + normal on that surface, so every future system
// (vessels / hotspots / probe / AI overlays) shares the same coordinate frame.
const WORKSPACE_WIDTH = 6;
const WORKSPACE_HEIGHT = 4;
const WORKSPACE_CURVATURE = 0.9;

interface WorkspaceLandmark {
  id: RegionId;
  /** Normalized surface coordinates (0..1). u → with, v → height. */
  u: number;
  v: number;
  accent: string;
}

// OD fundoscopic composition: optic disc on the LEFT, macula centre-right.
// OS mirrors horizontally through the eye transform (never a second geometry).
const WORKSPACE_LANDMARKS: WorkspaceLandmark[] = [
  { id: "opticDisc", u: 0.27, v: 0.52, accent: "#e8c98f" },
  { id: "macula", u: 0.62, v: 0.5, accent: "#e6b24a" },
  { id: "fovea", u: 0.62, v: 0.5, accent: "#d98a2b" },
];

// Absolute, tween-independent safety bounds shared by every code path.
// RETINAL_MAX stays clear of the retinal wall (R_RETINA) so the camera can NEVER
// cross the surface, and RETINAL_MIN keeps it away from the centre singularity.
const RETINAL_MIN = RETINAL_MACRO;
const RETINAL_MAX = Math.min(RETINAL_OVERVIEW, R_RETINA - 0.06);
const EYE_MIN = 2.2;
const EYE_MAX = 6.5;

const UP_AXIS = new THREE.Vector3(0, 1, 0);
// Whole-eye HOME: a three-quarter view (cornea clearly visible toward the
// viewer lower-left, globe volume centred, optic nerve receding upper-right) —
// never a flat, fully lateral silhouette.
const FRONT = new THREE.Vector3(2.15, 0.85, -2.35).normalize();

// Structures that get a visible, clickable 3D hotspot on the globe.
const STRUCTURE_MARKER_IDS = new Set<StructureId>([
  "sclera",
  "cornea",
  "iris",
  "lens",
  "opticNerve",
  "retina",
]);

interface Hotspot {
  id: RegionId;
  accent: THREE.Color;
  ring: THREE.Mesh;
  core: THREE.Mesh;
  hit: THREE.Mesh;
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

interface Tween {
  fromDir: THREE.Vector3;
  toDir: THREE.Vector3;
  fromRadius: number;
  toRadius: number;
  fromFade: number;
  toFade: number;
  fromFov: number;
  toFov: number;
  t: number;
  dur: number;
}

interface Framing {
  dir: THREE.Vector3;
  dist: number;
}

/** A sampled point + normal on the open retinal workspace surface. */
export interface RetinalSurfaceSample {
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

/**
 * Maps normalized UV coordinates (0..1) to a 3D point + normal on the open
 * retinal workspace. u=0 → left, u=1 → right, v=0 → bottom, v=1 → top. The
 * surface is shaped z = curvature·(nx² + ny²), so the vertex normal is derived
 * analytically. `offset` pushes the sample along the normal (toward the viewer
 * when positive), keeping landmarks sitting just above the tissue.
 */
export function getRetinalSurfacePoint(u: number, v: number, offset = 0): RetinalSurfaceSample {
  const halfW = WORKSPACE_WIDTH / 2;
  const halfH = WORKSPACE_HEIGHT / 2;
  const x = (u - 0.5) * WORKSPACE_WIDTH;
  const y = (v - 0.5) * WORKSPACE_HEIGHT;
  const nx = x / halfW;
  const ny = y / halfH;
  const z = WORKSPACE_CURVATURE * (nx * nx + ny * ny);
  const dfdx = (WORKSPACE_CURVATURE * 2 * nx) / halfW;
  const dfdy = (WORKSPACE_CURVATURE * 2 * ny) / halfH;
  const normal = new THREE.Vector3(-dfdx, -dfdy, 1).normalize();
  const position = new THREE.Vector3(x, y, z).addScaledVector(normal, offset);
  return { position, normal };
}

function dirOf(region: RegionDef): THREE.Vector3 {
  return new THREE.Vector3(region.dir[0], region.dir[1], region.dir[2]).normalize();
}

/** Mirrors a unit direction in X for the OS (left) eye. */
function mirrorForEye(dir: THREE.Vector3, eye: Eye): THREE.Vector3 {
  return eye === "OS" ? new THREE.Vector3(-dir.x, dir.y, dir.z) : dir.clone();
}

/**
 * Retinal coordinate helper — maps a unit direction on the globe to a point +
 * normal on the CURVED retina. This is the single shared coordinate frame every
 * retinal feature must use (landmarks, future vessels, probe, overlays, spatial
 * link), so nothing invents its own coordinates. `offset` pushes the sample
 * toward/away from the centre along the surface normal.
 */
export function getRetinalSurfaceSample(
  dir: THREE.Vector3,
  offset = 0
): RetinalSurfaceSample {
  const normal = dir.clone().normalize();
  return { position: normal.clone().multiplyScalar(R_RETINA + offset), normal };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Retinal-exploration framing. The default ("home") composition centres the
 * macula with the optic disc displaced laterally, mirroring a fundus layout.
 * Region selections travel toward their own target with a closer distance.
 */
function retinalFraming(selected: RegionId | null, eye: Eye = "OD"): Framing {
  const regionDir = (id: RegionId) => {
    const region = REGIONS.find((r) => r.id === id);
    return mirrorForEye(region ? dirOf(region) : new THREE.Vector3(0, 0, 1), eye);
  };
  const maculaDir = regionDir("macula");
  // The camera sits OPPOSITE the target region, so the OrbitControls target
  // (the globe centre) places that region dead-centre in the frame.
  const opposite = (id: RegionId) => regionDir(id).negate();
  if (selected === "opticDisc") return { dir: opposite("opticDisc"), dist: RETINAL_DISC };
  if (selected === "fovea") return { dir: opposite("fovea"), dist: RETINAL_FOVEA };
  if (selected === "macula") return { dir: opposite("macula"), dist: RETINAL_MACULA };
  // Whole-retina states ("Retina" / peripheral / vasculature / none) ALWAYS open
  // on the wide overview — never on a macro patch.
  return { dir: maculaDir.clone().negate(), dist: RETINAL_OVERVIEW };
}

export class RetinalSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock: THREE.Clock;

  private textures: THREE.Texture[] = [];

  private shellMat: THREE.MeshStandardMaterial;
  private retinaMat: THREE.MeshStandardMaterial;
  private vesselsMat: THREE.MeshStandardMaterial;
  private vesselsVenousMat!: THREE.MeshStandardMaterial;
  private vesselsDetail: THREE.Mesh[] = [];
  private choroidMat!: THREE.MeshStandardMaterial;
  private vitreousMat!: THREE.MeshStandardMaterial;
  private lensMat!: THREE.MeshStandardMaterial;
  private irisMat!: THREE.MeshStandardMaterial;
  private corneaMat!: THREE.MeshStandardMaterial;
  private nerveMat!: THREE.MeshStandardMaterial;
  private limbusMat!: THREE.MeshStandardMaterial;
  private corneaMesh!: THREE.Mesh;
  private limbusMesh!: THREE.Mesh;
  private pupilMesh!: THREE.Mesh;
  private cutawayPlane!: THREE.Plane;
  private cutawayOn = false;
  private layerMaterials: { id: StructureId; mat: THREE.MeshStandardMaterial; base: number }[] = [];
  private structureAnchors: { id: StructureId; position: THREE.Vector3; layer: AnatomyLayerId; inner: boolean }[] = [];
  private structureHits: THREE.Mesh[] = [];
  private structureMarkerGroup!: THREE.Group;
  private structureMarkers: { id: StructureId; ring: THREE.Mesh; core: THREE.Mesh; inner: boolean }[] = [];

  private organicTex: THREE.CanvasTexture;
  private techTex: THREE.CanvasTexture;
  private blobTex: THREE.CanvasTexture;

  private eyeGroup: THREE.Group;
  private retinalWorkspace: THREE.Group;
  private workspaceAnatomy!: THREE.Group;
  private workspaceHotspotGroup!: THREE.Group;
  private workspaceHotspots: Hotspot[] = [];
  private workspaceHitMeshes: THREE.Mesh[] = [];
  private workspaceAnchors: { id: RegionId; position: THREE.Vector3 }[] = [];
  private workspaceBlobs: { mesh: THREE.Mesh; u: number; v: number; offset: number }[] = [];
  private retina: THREE.Mesh;
  private retinaGeo!: THREE.SphereGeometry;
  private retinaBasePos!: Float32Array;
  private posteriorGroup!: THREE.Group;
  private discBlob: THREE.Mesh | null = null;
  private discTex!: THREE.CanvasTexture;
  private anatomy: THREE.Group;
  private vessels: THREE.Group;
  private landmarks: THREE.Group;
  private imagingOverlay: THREE.Group;
  private aiGroup: THREE.Group;
  private starfield: THREE.Points;
  private leader: THREE.Mesh;

  private eyeLights: THREE.Group;
  private retinaLights: THREE.Group;
  private internalLight!: THREE.PointLight;

  private hoverProbe: THREE.Group;
  private fixedProbe: THREE.Group;
  private hoverProbePoint: THREE.Vector3 | null = null;
  private fixedProbePoint: THREE.Vector3 | null = null;
  private lockPulseAt = -10;

  private hotspots: Hotspot[] = [];
  private hitMeshes: THREE.Mesh[] = [];
  private aiRings: THREE.Mesh[] = [];

  private raycaster: THREE.Raycaster;
  private pointer: THREE.Vector2;
  private inputs: SceneInputs;
  private tween: Tween | null = null;
  private shellFade = 1;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.inputs = { ...DEFAULT_INPUTS, layers: { ...DEFAULT_INPUTS.layers } };
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-2, -2);
    this.clock = new THREE.Clock();

    // Anatomical cutaway: a single clipping plane that removes the near wall of
    // the sclera/choroid so the inner structures become visible. The anterior
    // segment (cornea / iris / lens) is intentionally NOT clipped.
    this.cutawayPlane = new THREE.Plane(new THREE.Vector3(-0.57, -0.07, 0.81).normalize(), 0.2);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.localClippingEnabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    const canvas = this.renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "none";
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(EYE_FOV, width / height, 0.05, 100);
    this.camera.position.copy(FRONT.clone().multiplyScalar(this.eyeFitDistance()));

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.6;
    this.controls.zoomSpeed = 1;
    this.controls.minDistance = EYE_MIN;
    this.controls.maxDistance = EYE_MAX;
    this.controls.target.set(0, 0, 0);
    this.controls.update();

    // Textures (shared, disposed on teardown).
    this.organicTex = makeRetinaTexture(ORGANIC_PALETTE, 7);
    this.techTex = makeRetinaTexture(TECH_PALETTE, 21);
    this.blobTex = makeSoftBlobTexture();
    this.discTex = makeOpticDiscTexture();
    this.textures.push(this.organicTex, this.techTex, this.blobTex, this.discTex);

    this.eyeLights = this.buildEyeLights();
    this.retinaLights = this.buildRetinaLights();
    this.scene.add(this.eyeLights);
    this.scene.add(this.retinaLights);
    this.buildStarfield();

    // ── Global eye (sclera / cornea / iris / pupil) ──
    this.eyeGroup = this.buildEye();
    this.buildStructureAnchors();

    // ── Inner retina surface (concave fundus) ──
    this.retinaMat = new THREE.MeshStandardMaterial({
      map: this.organicTex,
      color: 0xffffff,
      emissive: 0x24110a,
      emissiveIntensity: 0.28,
      roughness: 0.94,
      metalness: 0,
      vertexColors: true,
      side: THREE.BackSide,
    });
    this.retinaGeo = new THREE.SphereGeometry(R_RETINA, 110, 80);
    this.retinaBasePos = Float32Array.from(
      (this.retinaGeo.attributes.position as THREE.BufferAttribute).array as Float32Array
    );
    this.applyRetinaRegions();
    this.retina = new THREE.Mesh(this.retinaGeo, this.retinaMat);
    this.scene.add(this.retina);

    // ── Experimental open retinal workspace (TAREFA 3 validation surface) ──
    this.retinalWorkspace = createRetinalWorkspace();
    this.retinalWorkspace.position.copy(WORKSPACE_TARGET);
    this.retinalWorkspace.visible = false;
    this.scene.add(this.retinalWorkspace);
    this.buildWorkspaceLandmarks();

    this.anatomy = new THREE.Group();
    this.buildAnatomy();
    this.buildPosterior();
    this.buildHotspots();
    this.buildImagingOverlay();
    this.buildAiOverlay();

    this.leader = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0025, 0.0025, 0.13, 6),
      new THREE.MeshBasicMaterial({ color: 0x8fe6da })
    );
    this.leader.visible = false;
    this.scene.add(this.leader);

    this.hoverProbe = this.makeProbeMarker(false);
    this.fixedProbe = this.makeProbeMarker(true);
    this.scene.add(this.hoverProbe);
    this.scene.add(this.fixedProbe);

    this.apply();
  }

  // ── Construction ──

  private buildEyeLights(): THREE.Group {
    const g = new THREE.Group();
    // Low ambient + hemisphere so shadows stay readable, never flat.
    g.add(new THREE.AmbientLight(0x223038, 0.55));
    g.add(new THREE.HemisphereLight(0xd8ecf2, 0x050a0e, 0.7));

    // KEY — frontal/superior, warm, the main volumetric highlight (cornea).
    const key = new THREE.DirectionalLight(0xfff3e2, 1.45);
    key.position.set(-2.3, 2.7, -2.9);
    g.add(key);

    // FILL — opposite side, weaker and cooler, keeps the shadow side legible.
    const fill = new THREE.DirectionalLight(0xbfe0e0, 0.32);
    fill.position.set(2.7, -1.3, 2.8);
    g.add(fill);

    // RIM — posterior/lateral, separates the globe silhouette from the bg.
    const rim = new THREE.DirectionalLight(0xcfeee8, 0.6);
    rim.position.set(1.4, 1.5, 3.6);
    g.add(rim);

    // INTERNAL — an extremely discreet neutral fill inside the globe so the
    // inner structures stay legible when the cutaway exposes them. No neon.
    this.internalLight = new THREE.PointLight(0xfff2e2, 0.12, 3.2, 1.8);
    this.internalLight.position.set(0.1, 0.08, -0.12);
    g.add(this.internalLight);
    return g;
  }

  /**
   * Retinal rig: an offset core light reveals the concavity, a warm ambient keeps
   * the tissue organic, and a very discreet rim separates the surface from the
   * background. No strong specular, no bloom.
   */
  private buildRetinaLights(): THREE.Group {
    const g = new THREE.Group();
    g.add(new THREE.AmbientLight(0x4a2a1e, 0.95));
    g.add(new THREE.HemisphereLight(0xffd2a8, 0x160604, 0.4));

    // The core light is OFFSET from the centre: a light exactly at the centre
    // would illuminate every point identically and flatten the bowl. The offset
    // produces the bright-centre → dark-edge gradient that reads as concavity.
    const core = new THREE.PointLight(0xffe2c0, 1.35, 3.2, 1.6);
    core.position.set(0.12, 0.08, 0.24);
    g.add(core);

    const key = new THREE.DirectionalLight(0xffd0a0, 0.75);
    key.position.set(0.32, 0.62, 1.0);
    g.add(key);

    const macula = REGIONS.find((r) => r.id === "macula");
    const mac = new THREE.PointLight(0xffd9a0, 0.5, 2.6, 2);
    if (macula) mac.position.copy(dirOf(macula).multiplyScalar(0.28));
    g.add(mac);

    const rim = new THREE.DirectionalLight(0xff9a6a, 0.35);
    rim.position.set(1.4, 1.0, 1.6);
    g.add(rim);
    return g;
  }

  private buildEye(): THREE.Group {
    const group = new THREE.Group();
    group.name = "eyeAnatomy";
    this.layerMaterials = [];

    // Choroid — dark vascular shell just inside the sclera.
    const choroid = buildChoroid(R_SHELL - 0.022);
    this.choroidMat = choroid.material as THREE.MeshStandardMaterial;
    group.add(choroid.mesh);
    this.layerMaterials.push({ id: "choroid", mat: this.choroidMat, base: this.choroidMat.emissiveIntensity });

    // Sclera — off-white outer shell (clipped in cutaway).
    const sclera = buildSclera(R_SHELL);
    this.shellMat = sclera.material as THREE.MeshStandardMaterial;
    this.shellMat.renderOrder = 2;
    if (this.shellMat.map) this.textures.push(this.shellMat.map);
    group.add(sclera.mesh);
    this.layerMaterials.push({ id: "sclera", mat: this.shellMat, base: this.shellMat.emissiveIntensity });

    // Vitreous — nearly invisible gel filling the globe.
    const vitreous = buildVitreous(R_RETINA - 0.05);
    this.vitreousMat = vitreous.material as THREE.MeshStandardMaterial;
    group.add(vitreous.mesh);
    this.layerMaterials.push({ id: "vitreous", mat: this.vitreousMat, base: 0 });

    // Anterior segment — cornea, limbus, iris, pupil and lens (never clipped).
    this.corneaMesh = buildCornea();
    this.corneaMat = this.corneaMesh.material as THREE.MeshStandardMaterial;
    this.corneaMesh.renderOrder = 4;
    group.add(this.corneaMesh);

    // Limbus — discreet ring at the cornea ⇄ sclera junction.
    this.limbusMesh = buildLimbus();
    this.limbusMat = this.limbusMesh.material as THREE.MeshStandardMaterial;
    this.limbusMesh.renderOrder = 4;
    group.add(this.limbusMesh);

    const iris = buildIris();
    this.irisMat = iris.material as THREE.MeshStandardMaterial;
    iris.renderOrder = 3;
    if (this.irisMat.map) this.textures.push(this.irisMat.map as THREE.Texture);
    group.add(iris);

    this.pupilMesh = buildPupil();
    this.pupilMesh.renderOrder = 3;
    if (this.pupilMesh.material instanceof THREE.MeshBasicMaterial && this.pupilMesh.material.map) {
      this.textures.push(this.pupilMesh.material.map);
    }
    group.add(this.pupilMesh);

    const lens = buildLens();
    this.lensMat = lens.material as THREE.MeshStandardMaterial;
    group.add(lens.mesh);
    this.layerMaterials.push({ id: "lens", mat: this.lensMat, base: 0 });

    // The optic nerve is built together with the rest of the POSTERIOR anatomy
    // (see buildPosterior) so it can be re-aligned/mirrored with OD ⇄ OS.
    this.scene.add(group);
    return group;
  }

  /**
   * Invisible hit-spheres + label anchors for every selectable structure. The
   * inner ones are only reachable/labelled once the shell is see-through
   * (cutaway or reduced sclera opacity).
   */
  private buildStructureAnchors(): void {
    this.structureAnchors = [];
    this.structureHits = [];
    this.structureMarkers = [];
    this.structureMarkerGroup = new THREE.Group();
    this.structureMarkerGroup.name = "structureHotspots";
    this.scene.add(this.structureMarkerGroup);

    const discDir = this.regionDir("opticDisc");
    const maculaDir = this.regionDir("macula");
    const foveaDir = this.regionDir("fovea");

    const defs: { id: StructureId; layer: AnatomyLayerId; position: THREE.Vector3; inner: boolean; radius: number }[] = [
      { id: "sclera", layer: "sclera", position: new THREE.Vector3(0.72, 0.5, 0.2).normalize().multiplyScalar(R_SHELL - 0.01), inner: false, radius: 0.24 },
      { id: "cornea", layer: "cornea", position: new THREE.Vector3(0, 0, -1.02), inner: false, radius: 0.3 },
      { id: "iris", layer: "iris", position: new THREE.Vector3(0, 0, -0.84), inner: false, radius: 0.28 },
      { id: "lens", layer: "lens", position: new THREE.Vector3(0, 0, -0.5), inner: false, radius: 0.28 },
      { id: "opticNerve", layer: "opticNerve", position: discDir.clone().multiplyScalar(1.55), inner: false, radius: 0.34 },
      { id: "vitreous", layer: "vitreous", position: new THREE.Vector3(0.05, 0.02, 0.1), inner: true, radius: 0.26 },
      { id: "retina", layer: "retina", position: new THREE.Vector3(-0.3, 0.42, 0.85).normalize().multiplyScalar(R_RETINA - 0.02), inner: true, radius: 0.22 },
      { id: "macula", layer: "retina", position: maculaDir.clone().multiplyScalar(R_RETINA - 0.02), inner: true, radius: 0.16 },
      { id: "fovea", layer: "retina", position: foveaDir.clone().multiplyScalar(R_RETINA - 0.02), inner: true, radius: 0.08 },
      { id: "opticDisc", layer: "retina", position: discDir.clone().multiplyScalar(R_RETINA - 0.02), inner: true, radius: 0.16 },
    ];

    defs.forEach((d) => {
      this.structureAnchors.push({ id: d.id, position: d.position.clone(), layer: d.layer, inner: d.inner });
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(d.radius, 12, 12),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.copy(d.position);
      hit.userData.structureId = d.id;
      hit.userData.inner = d.inner;
      this.structureHits.push(hit);
      this.scene.add(hit);

      // Visible, clickable 3D hotspot for the anatomical structures. Kept very
      // discreet on purpose — the anatomy must never read as a row of buttons.
      if (STRUCTURE_MARKER_IDS.has(d.id)) {
        const normal = d.position.clone().normalize();
        const face = d.position.clone().addScaledVector(normal, 0.6);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.017, 0.025, 36),
          new THREE.MeshBasicMaterial({ color: 0x13d8e8, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
        );
        const core = new THREE.Mesh(
          new THREE.CircleGeometry(0.006, 18),
          new THREE.MeshBasicMaterial({ color: 0x13d8e8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
        );
        ring.position.copy(d.position);
        core.position.copy(d.position);
        ring.lookAt(face);
        core.lookAt(face);
        ring.renderOrder = 6;
        core.renderOrder = 6;
        this.structureMarkerGroup.add(ring);
        this.structureMarkerGroup.add(core);
        this.structureMarkers.push({ id: d.id, ring, core, inner: d.inner });
      }
    });
  }

  /** Eye-aware unit direction of a retinal region (mirrors in X for OS). */
  private regionDir(id: RegionId): THREE.Vector3 {
    const region = REGIONS.find((r) => r.id === id);
    const base = region ? dirOf(region) : new THREE.Vector3(0, 0, 1);
    return mirrorForEye(base, this.inputs.eye);
  }

  /**
   * Bakes the retinal posterior anatomy into the CURVED surface itself:
   *  - a gentle posterior-pole luminance gradient (pole brighter, rim darker);
   *  - the macula as a soft, darker maroon region INTEGRATED in the tissue;
   *  - the fovea as a smaller, darker pit inside the macula;
   *  - a subtle macular bowl + foveal depression (smooth, no hard normal jumps).
   * No separate blob meshes → the regions can never read as pasted "buttons".
   * Runs once at build and again on OD ⇄ OS (never per frame).
   */
  private applyRetinaRegions(): void {
    const geo = this.retinaGeo;
    if (!geo || !this.retinaBasePos) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    let col = geo.attributes.color as THREE.BufferAttribute | undefined;
    if (!col) {
      col = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
      geo.setAttribute("color", col);
    }
    const maculaDir = this.regionDir("macula");
    const foveaDir = this.regionDir("fovea");
    const posterior = maculaDir.clone(); // posterior-pole reference
    const base = this.retinaBasePos;
    const v = new THREE.Vector3();

    // Tint multipliers (applied in linear-ish space via vertex colours).
    const MAC = { r: 0.6, g: 0.4, b: 0.34 };
    const FOV = { r: 0.42, g: 0.25, b: 0.19 };

    for (let i = 0; i < pos.count; i += 1) {
      const ix = i * 3;
      v.set(base[ix], base[ix + 1], base[ix + 2]);
      const dir = v.clone().normalize();

      // Very subtle geometry: macular bowl + foveal pit (no abrupt normals).
      const mac = smoothstep(0.9, 1.0, dir.dot(maculaDir)) * 0.008;
      const fov = smoothstep(0.966, 1.0, dir.dot(foveaDir)) * 0.01;
      const r = R_RETINA + mac + fov;
      pos.setXYZ(i, dir.x * r, dir.y * r, dir.z * r);

      // Posterior-pole luminance gradient — reveals curvature in every mode.
      const pole = smoothstep(0.42, 1.0, dir.dot(posterior));
      const mul = 0.72 + pole * 0.42;

      // Macula / fovea tints — soft, borderless, integrated in the tissue.
      const macF = smoothstep(0.9, 0.995, dir.dot(maculaDir));
      const fovF = smoothstep(0.966, 1.0, dir.dot(foveaDir));
      const cr = (1 + (MAC.r - 1) * macF) * (1 + (FOV.r - 1) * fovF);
      const cg = (1 + (MAC.g - 1) * macF) * (1 + (FOV.g - 1) * fovF);
      const cb = (1 + (MAC.b - 1) * macF) * (1 + (FOV.b - 1) * fovF);
      col.setXYZ(i, mul * cr, mul * cg, mul * cb);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    geo.computeVertexNormals();
  }

  /**
   * Builds (and rebuilds on eye change) the POSTERIOR anatomy — the optic nerve
   * and the retinal vascular arcades — aligned to the eye's optic-disc direction
   * and mirrored for OS. Reuses the existing builders (no redesign of the tree).
   */
  private buildPosterior(): void {
    if (!this.posteriorGroup) {
      this.posteriorGroup = new THREE.Group();
      this.posteriorGroup.name = "posteriorAnatomy";
      this.scene.add(this.posteriorGroup);
    } else {
      // Dispose the previous build's geometry + materials before rebuilding.
      this.posteriorGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      this.posteriorGroup.clear();
    }

    const mirror = this.inputs.eye === "OS";
    const discDir = this.regionDir("opticDisc");

    const nerve = buildNerve(discDir, R_RETINA);
    this.nerveMat = nerve.material as THREE.MeshStandardMaterial;
    this.posteriorGroup.add(nerve.mesh);

    const built = buildVascularTree({
      discDir,
      anchors: opticDiscVascularAnchors(this.inputs.eye),
      maculaDir: this.regionDir("macula"),
      foveaDir: this.regionDir("fovea"),
      surface: (dir, offset) => getRetinalSurfaceSample(dir, offset),
      hand: mirror ? -1 : 1,
    });
    this.vesselsMat = built.arterialMaterial;
    this.vesselsVenousMat = built.venousMaterial;
    this.vesselsDetail = built.detailMeshes;
    this.vessels = built.group;
    this.posteriorGroup.add(this.vessels);

    // Keep the emissive-boost table pointing at the freshly built nerve.
    this.layerMaterials = this.layerMaterials.filter((l) => l.id !== "opticNerve");
    this.layerMaterials.push({ id: "opticNerve", mat: this.nerveMat, base: this.nerveMat.emissiveIntensity });
  }

  /** Re-aligns the posterior anatomy after an OD ⇄ OS switch (contained, no rebuild of the scene). */
  private applyEyeAnatomy(): void {
    this.applyRetinaRegions();
    this.buildPosterior();
    this.repositionDisc();
    this.repositionAnchors();
    this.repositionLandmarks();
    this.apply();
  }

  private repositionDisc(): void {
    if (!this.discBlob) return;
    const dir = this.regionDir("opticDisc");
    this.discBlob.position.copy(dir).multiplyScalar(R_RETINA - 0.006);
    this.discBlob.lookAt(dir.clone().multiplyScalar(2));
  }

  /** Re-projects the region-based structure anchors + layers on an eye switch. */
  private repositionAnchors(): void {
    const regionIds: StructureId[] = ["macula", "opticDisc", "fovea"];
    regionIds.forEach((id) => {
      const a = this.structureAnchors.find((x) => x.id === id);
      if (!a) return;
      const dir = this.regionDir(id as RegionId);
      a.position.copy(dir.clone().multiplyScalar(R_RETINA - 0.02));
    });
    // The optic nerve follows the optic disc.
    const nerveAnchor = this.structureAnchors.find((x) => x.id === "opticNerve");
    if (nerveAnchor) nerveAnchor.position.copy(this.regionDir("opticDisc").multiplyScalar(1.55));

    this.structureAnchors.forEach((a, index) => {
      const hit = this.structureHits[index];
      if (hit) hit.position.copy(a.position);
    });
    this.structureMarkers.forEach((m) => {
      const a = this.structureAnchors.find((x) => x.id === m.id);
      if (!a) return;
      const dir = a.position.clone().normalize();
      const face = a.position.clone().addScaledVector(dir, 0.6);
      m.ring.position.copy(a.position);
      m.core.position.copy(a.position);
      m.ring.lookAt(face);
      m.core.lookAt(face);
    });
  }

  /** Re-projects the retinal region landmarks + hotspots on an eye switch. */
  private repositionLandmarks(): void {
    this.hotspots.forEach((h) => {
      const dir = this.regionDir(h.id);
      const position = dir.clone().multiplyScalar(R_RETINA - 0.02);
      h.position.copy(position);
      h.normal.copy(dir);
      h.ring.position.copy(position);
      h.core.position.copy(position);
      h.hit.position.copy(position);
      h.ring.lookAt(dir.clone().multiplyScalar(2));
      h.core.lookAt(dir.clone().multiplyScalar(2));
    });
  }

  private buildStarfield(): void {
    const count = 150;
    const positions = new Float32Array(count * 3);
    const rnd = mulberry32(1337);
    for (let i = 0; i < count; i += 1) {
      const r = 6 + rnd() * 6;
      const theta = rnd() * Math.PI * 2;
      const phi = Math.acos(2 * rnd() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x4fd0c4,
      size: 0.032,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.starfield = new THREE.Points(geo, mat);
    this.scene.add(this.starfield);
  }

  private placeOnSurface(mesh: THREE.Object3D, region: RegionDef, radius: number): void {
    const dir = dirOf(region);
    mesh.position.copy(dir).multiplyScalar(radius);
    mesh.lookAt(dir.clone().multiplyScalar(2));
  }

  /** Soft tissue overlay (disc / cup) — no hard artificial circle. */
  private buildBlob(
    region: RegionDef,
    radius: number,
    color: number,
    opacity: number,
    offset: number,
    tex: THREE.Texture = this.blobTex,
    oval = 1
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 56),
      new THREE.MeshStandardMaterial({
        map: tex,
        color,
        transparent: true,
        opacity,
        roughness: 0.92,
        metalness: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        alphaTest: 0.02,
      })
    );
    if (oval !== 1) mesh.scale.set(1, oval, 1);
    this.placeOnSurface(mesh, region, R_RETINA - offset);
    return mesh;
  }

  private buildAnatomy(): void {
    // The macula and the fovea are baked into the CURVED retinal surface itself
    // (see applyRetinaRegions) so they read as integrated tissue regions, never
    // as pasted markers. Only the optic disc keeps a soft overlay mesh.
    const disc = REGIONS.find((r) => r.id === "opticDisc");
    if (disc) {
      // Pale cream / soft pink oval with a discreet central cup. The vertical
      // oval is baked into the texture, so the mesh keeps a 1:1 aspect.
      this.discBlob = this.buildBlob(disc, 0.15, 0xffffff, 0.95, 0.006, this.discTex);
      const discDir = this.regionDir("opticDisc");
      this.discBlob.position.copy(discDir).multiplyScalar(R_RETINA - 0.006);
      this.discBlob.lookAt(discDir.clone().multiplyScalar(2));
      this.anatomy.add(this.discBlob);
    }

    this.scene.add(this.anatomy);
  }

  private buildHotspots(): void {
    this.landmarks = new THREE.Group();
    REGIONS.forEach((region) => {
      const dir = mirrorForEye(dirOf(region), this.inputs.eye);
      const accent = new THREE.Color(region.accent);
      const position = dir.clone().multiplyScalar(R_RETINA - 0.02);
      const normal = dir.clone();

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.026, 0.038, 40),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.position.copy(position);
      ring.lookAt(dir.clone().multiplyScalar(2));

      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.009, 20),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false })
      );
      core.position.copy(position);
      core.lookAt(dir.clone().multiplyScalar(2));

      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 12, 12),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.copy(position);
      hit.userData.regionId = region.id;

      this.landmarks.add(ring);
      this.landmarks.add(core);
      this.landmarks.add(hit);
      this.hitMeshes.push(hit);
      this.hotspots.push({ id: region.id, accent, ring, core, hit, position, normal });
    });
    this.scene.add(this.landmarks);
  }

  // ── TAREFA 4 — Retinal Workspace landmarks (Optic Disc / Macula / Fovea) ──

  /** Samples the workspace surface applying the OD/OS horizontal mirroring. */
  private workspaceSample(u: number, v: number, offset: number): RetinalSurfaceSample {
    const eu = this.inputs.eye === "OS" ? 1 - u : u;
    return getRetinalSurfacePoint(eu, v, offset);
  }

  /** Soft tissue overlay that follows the curved workspace surface. */
  private buildSurfaceBlob(
    u: number,
    v: number,
    radius: number,
    color: number,
    opacity: number,
    offset: number
  ): THREE.Mesh {
    const sample = this.workspaceSample(u, v, offset);
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 56),
      new THREE.MeshStandardMaterial({
        map: this.blobTex,
        color,
        transparent: true,
        opacity,
        roughness: 0.92,
        metalness: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        alphaTest: 0.02,
        emissive: new THREE.Color(color).multiplyScalar(0.3),
        emissiveIntensity: 0.6,
      })
    );
    mesh.position.copy(sample.position);
    mesh.lookAt(sample.position.clone().add(sample.normal));
    this.workspaceBlobs.push({ mesh, u, v, offset });
    return mesh;
  }

  private buildWorkspaceLandmarks(): void {
    // Tissue layer (disc / cup / macula / fovea) rides the surface.
    this.workspaceAnatomy = new THREE.Group();
    this.workspaceAnatomy.name = "retinalWorkspaceAnatomy";
    this.retinalWorkspace.add(this.workspaceAnatomy);

    const disc = WORKSPACE_LANDMARKS.find((l) => l.id === "opticDisc")!;
    const macula = WORKSPACE_LANDMARKS.find((l) => l.id === "macula")!;
    const fovea = WORKSPACE_LANDMARKS.find((l) => l.id === "fovea")!;

    // Optic disc — pale yellow-pink soft oval with a lighter centre + small cup.
    const discBlob = this.buildSurfaceBlob(disc.u, disc.v, 0.3, 0xf0dcb0, 0.92, 0.004);
    discBlob.scale.set(1, 0.82, 1);
    this.workspaceAnatomy.add(discBlob);
    const discCup = this.buildSurfaceBlob(disc.u, disc.v, 0.105, 0xc08a4a, 0.55, 0.014);
    this.workspaceAnatomy.add(discCup);

    // Macula — soft darker reddish-brown region integrated in the tissue.
    const maculaBlob = this.buildSurfaceBlob(macula.u, macula.v, 0.58, 0x5a2110, 0.58, 0.004);
    maculaBlob.scale.set(1, 0.92, 1);
    this.workspaceAnatomy.add(maculaBlob);

    // Fovea — tiny darker pit at the macula centre.
    const foveaBlob = this.buildSurfaceBlob(fovea.u, fovea.v, 0.15, 0x340d05, 0.72, 0.011);
    this.workspaceAnatomy.add(foveaBlob);

    // New UV hotspots (hover / click). Ring + core are subtle markers riding the
    // surface; the invisible hit sphere drives raycasting.
    this.workspaceHotspotGroup = new THREE.Group();
    this.workspaceHotspotGroup.name = "retinalWorkspaceHotspots";
    this.retinalWorkspace.add(this.workspaceHotspotGroup);

    WORKSPACE_LANDMARKS.forEach((l) => {
      const accent = new THREE.Color(l.accent);
      const sample = this.workspaceSample(l.u, l.v, 0.02);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.07, 0.088, 44),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
      );
      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.02, 22),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
      );
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(l.id === "fovea" ? 0.12 : 0.2, 12, 12),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      ring.position.copy(sample.position);
      core.position.copy(sample.position);
      ring.lookAt(sample.position.clone().add(sample.normal));
      core.lookAt(sample.position.clone().add(sample.normal));
      hit.position.copy(sample.position);
      // Make the tiny fovea reachable: nudge its hit sphere in front of the
      // macula hit sphere so a click at the very centre resolves to the fovea.
      if (l.id === "fovea") hit.position.addScaledVector(sample.normal, 0.12);
      hit.userData.regionId = l.id;

      this.workspaceHotspotGroup.add(ring);
      this.workspaceHotspotGroup.add(core);
      this.workspaceHotspotGroup.add(hit);
      this.workspaceHitMeshes.push(hit);
      this.workspaceHotspots.push({
        id: l.id,
        accent,
        ring,
        core,
        hit,
        position: sample.position.clone(),
        normal: sample.normal.clone(),
      });
      this.workspaceAnchors.push({ id: l.id, position: sample.position.clone() });
    });
  }

  /** Repositions every workspace landmark when the eye switches (OD ⇄ OS). */
  private applyWorkspaceEye(): void {
    if (!this.workspaceAnatomy) return;
    this.workspaceBlobs.forEach((b) => {
      const s = this.workspaceSample(b.u, b.v, b.offset);
      b.mesh.position.copy(s.position);
      b.mesh.lookAt(s.position.clone().add(s.normal));
    });
    WORKSPACE_LANDMARKS.forEach((l) => {
      const h = this.workspaceHotspots.find((x) => x.id === l.id);
      if (!h) return;
      const s = this.workspaceSample(l.u, l.v, 0.02);
      h.position.copy(s.position);
      h.normal.copy(s.normal);
      h.ring.position.copy(s.position);
      h.core.position.copy(s.position);
      h.ring.lookAt(s.position.clone().add(s.normal));
      h.core.lookAt(s.position.clone().add(s.normal));
      h.hit.position.copy(s.position);
      if (l.id === "fovea") h.hit.position.addScaledVector(s.normal, 0.12);
      const a = this.workspaceAnchors.find((x) => x.id === l.id);
      if (a) a.position.copy(s.position);
    });
  }

  private updateWorkspaceHotspotStyles(): void {
    this.workspaceHotspots.forEach((h) => {
      const isSelected = h.id === this.inputs.selected;
      const isHovered = h.id === this.inputs.hovered;
      const mat = h.ring.material as THREE.MeshBasicMaterial;
      const coreMat = h.core.material as THREE.MeshBasicMaterial;
      if (isSelected) mat.color.set(0xfff2d0);
      else if (isHovered) mat.color.set(0xffffff);
      else mat.color.copy(h.accent);
      mat.opacity = isSelected || isHovered ? 1 : 0.32;
      coreMat.color.copy(isSelected ? new THREE.Color(0xfff2d0) : h.accent);
      coreMat.opacity = isSelected || isHovered ? 1 : 0.5;
    });
  }

  /**
   * Screen-space positions of the workspace landmark anchors for the HUD labels.
   * Returns an empty list when not in retinal mode (or landmarks hidden).
   */
  getWorkspaceLabelPositions(): { id: RegionId; x: number; y: number; behind: boolean }[] {
    if (this.inputs.cameraMode !== "retinal" || !this.inputs.layers.landmarks) return [];
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    return this.workspaceAnchors.map((a) => {
      const world = a.position.clone().add(this.retinalWorkspace.position);
      const p = world.project(this.camera);
      return { id: a.id, x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h, behind: p.z > 1 };
    });
  }

  /**
   * Screen-space positions of the anatomical structure labels. Inner structures
   * are only projected once the shell is see-through (cutaway / low sclera
   * opacity), so labels always correspond to something actually visible.
   */
  getStructureLabelPositions(): { id: StructureId; x: number; y: number; behind: boolean }[] {
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const shellClear = this.inputs.cutaway || this.inputs.opacity.sclera < 55;
    return this.structureAnchors
      .filter((a) => Boolean(this.inputs.layers[a.layer]) && (!a.inner || shellClear))
      .map((a) => {
        const p = a.position.clone().project(this.camera);
        return { id: a.id, x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h, behind: p.z > 1 };
      });
  }

  private buildImagingOverlay(): void {
    this.imagingOverlay = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0x5fe0d0, transparent: true, opacity: 0.16, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i += 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R_RETINA - 0.03, 0.0016, 6, 96), mat);
      ring.rotation.x = Math.PI / 2 + (i - 1) * 0.34;
      this.imagingOverlay.add(ring);
    }
    this.imagingOverlay.visible = false;
    this.scene.add(this.imagingOverlay);
  }

  private buildAiOverlay(): void {
    this.aiGroup = new THREE.Group();
    const palette = [0x9fe6da, 0x63d0c0, 0x4fb8a8];
    for (let i = 0; i < 3; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.06 + i * 0.035, 0.075 + i * 0.035, 48),
        new THREE.MeshBasicMaterial({
          color: palette[i],
          transparent: true,
          opacity: 0.55 - i * 0.13,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      this.aiRings.push(ring);
      this.aiGroup.add(ring);
    }
    this.aiGroup.visible = false;
    this.scene.add(this.aiGroup);
  }

  /** Probe marker: thin scientific crosshair; the fixed one adds a soft ring. */
  private makeProbeMarker(fixed: boolean): THREE.Group {
    const group = new THREE.Group();
    const color = fixed ? 0xffffff : 0x9fe6da;
    const opacity = fixed ? 0.95 : 0.75;
    const mkMat = () =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthTest: false,
        depthWrite: false,
      });

    if (fixed) {
      group.add(new THREE.Mesh(new THREE.RingGeometry(0.014, 0.02, 36), mkMat()));
    }
    group.add(new THREE.Mesh(new THREE.CircleGeometry(fixed ? 0.0055 : 0.004, 18), mkMat()));
    group.add(new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.0011), mkMat()));
    group.add(new THREE.Mesh(new THREE.PlaneGeometry(0.0011, 0.058), mkMat()));

    group.visible = false;
    group.renderOrder = 999;
    group.traverse((o) => {
      o.renderOrder = 999;
    });
    return group;
  }

  // ── Public API ──

  setInputs(partial: Partial<SceneInputs>): void {
    const eyeChanged = partial.eye !== undefined && partial.eye !== this.inputs.eye;
    this.inputs = {
      ...this.inputs,
      ...partial,
      layers: { ...this.inputs.layers, ...(partial.layers ?? {}) },
      opacity: { ...this.inputs.opacity, ...(partial.opacity ?? {}) },
    };
    if (eyeChanged) {
      // Laterality switch: re-align the posterior anatomy (retinal regions,
      // optic disc, landmarks, nerve + vessels) without rebuilding the scene.
      this.applyEyeAnatomy();
      return;
    }
    this.apply();
  }

  setCameraMode(mode: CameraMode, instant = false, region: RegionId | null = null): void {
    if (this.inputs.cameraMode === mode && !instant) return;
    this.inputs = { ...this.inputs, cameraMode: mode };

    if (mode === "retinal") {
      // RETINAL EXPLORATION — the cinematic VITREOUS FLIGHT: the camera travels
      // from outside the globe, the sclera fades to see-through, and it comes to
      // rest INSIDE the vitreous looking at the concave fundus. `region` lets the
      // same flight land straight on a landmark (macula / disc / fovea).
      this.enterRetinalCamera(region, instant, region ? 1.1 : 1.5);
      return;
    }

    // → back to the GLOBAL EYE VIEW (existing cinematic behaviour preserved).
    // The ANGLE is the artistic preset; the DISTANCE is the responsive fit.
    this.controls.rotateSpeed = 0.6;
    const toDir = FRONT.clone();
    const toRadius = this.eyeFitDistance();
    const toFov = EYE_FOV;

    if (instant) {
      this.tween = null;
      this.camera.position.copy(toDir.clone().multiplyScalar(toRadius));
      this.controls.target.set(0, 0, 0);
      this.shellFade = 1;
      this.camera.near = 0.05;
      this.camera.far = 100;
      this.camera.fov = toFov;
      this.camera.updateProjectionMatrix();
      this.applyModeRange();
      this.releaseControls();
      this.controls.update();
      this.apply();
      return;
    }

    this.startTween(toDir, toRadius, 1, 0.95, toFov);
    this.apply();
  }

  /** True when the camera currently lives inside the globe (retinal mode). */
  isRetinalMode(): boolean {
    return this.inputs.cameraMode === "retinal";
  }

  /**
   * The cinematic vitreous flight. Fades the sclera and dollies the camera to the
   * target framing INSIDE the globe. `instant` snaps (used on HOME/reset edges);
   * otherwise it eases with an organic duration.
   */
  enterRetinalCamera(region: RegionId | null, instant = false, dur = 1.4): void {
    this.inputs = { ...this.inputs, cameraMode: "retinal" };
    this.controls.rotateSpeed = 0.5;
    const framing = retinalFraming(region, this.inputs.eye);
    const toFov = this.fovFromDistance(framing.dist);
    if (instant) {
      this.tween = null;
      this.camera.position.copy(framing.dir.clone().multiplyScalar(framing.dist));
      this.controls.target.set(0, 0, 0);
      this.shellFade = 0.12;
      this.applyShellFade();
      this.camera.near = 0.03;
      this.camera.far = 20;
      this.camera.fov = toFov;
      this.camera.updateProjectionMatrix();
      this.applyModeRange();
      this.releaseControls();
      this.controls.update();
      this.apply();
      return;
    }
    // Fade the shell so the camera can visually cross the sclera + vitreous.
    this.startTween(framing.dir, framing.dist, 0.12, dur, toFov);
    this.apply();
  }

  hitTest(clientX: number, clientY: number): StructureId | null {
    this.setPointer(clientX, clientY);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const shellClear = this.inputs.cutaway || this.inputs.opacity.sclera < 55;
    const meshes = this.structureHits.filter((m) => (m.userData.inner ? shellClear : true));
    const hits = this.raycaster.intersectObjects(meshes, false);
    return hits.length ? (hits[0].object.userData.structureId as StructureId) : null;
  }

  /** Raycasts the retinal surface (retinal mode only) and moves the hover probe. */
  updateHover(clientX: number, clientY: number): StructureId | null {
    // The legacy retinal probe stays parked; we only resolve the hovered structure.
    this.hoverProbePoint = null;
    this.hoverProbe.visible = false;
    return this.hitTest(clientX, clientY);
  }

  commitProbe(): ProbePoint | null {
    if (!this.hoverProbePoint) return null;
    const point = this.hoverProbePoint.clone();
    this.fixedProbePoint = point;
    this.placeMarker(this.fixedProbe, point);
    this.lockPulseAt = this.clock.getElapsedTime();
    return this.toProbePoint(point);
  }

  fixProbeAtRegion(id: RegionId): ProbePoint | null {
    const region = REGIONS.find((r) => r.id === id);
    if (!region) return null;
    const point = this.regionDir(id).multiplyScalar(R_RETINA);
    this.fixedProbePoint = point;
    this.placeMarker(this.fixedProbe, point);
    this.lockPulseAt = this.clock.getElapsedTime();
    return this.toProbePoint(point);
  }

  clearProbe(): void {
    this.fixedProbePoint = null;
    this.fixedProbe.visible = false;
  }

  hasFixedProbe(): boolean {
    return Boolean(this.fixedProbePoint);
  }

  focusRegion(id: RegionId | null, _distance = 2.0): void {
    if (!id) {
      this.resetView();
      return;
    }
    if (this.inputs.cameraMode === "retinal") {
      // Re-frame INSIDE the globe onto the requested landmark (soft macro dive).
      this.enterRetinalCamera(id, false, 0.9);
      return;
    }
    const region = REGIONS.find((r) => r.id === id);
    const dir = region ? this.regionDir(id) : FRONT;
    const toPos = dir.clone().multiplyScalar(2.0);
    toPos.y += 0.12;
    this.startTween(toPos.clone().normalize(), toPos.length(), this.shellFade, 0.85, EYE_FOV);
  }

  /**
   * Smooth camera focus onto an EXTERNAL/anatomical STRUCTURE (cornea / iris /
   * lens / sclera / optic nerve …). Rotates the orbit toward the structure and
   * dollies in softly; the OrbitControls target stays at the globe centre.
   */
  focusStructure(id: StructureId): void {
    const anchor = this.structureAnchors.find((a) => a.id === id);
    if (!anchor) return;
    if (this.inputs.cameraMode === "retinal") return; // region framing owns the inside
    const dir = anchor.position.clone();
    if (dir.lengthSq() < 1e-6) dir.copy(FRONT);
    dir.normalize();
    const dist = anchor.inner ? EYE_MIN + 0.3 : EYE_MIN + 0.5;
    this.startTween(dir, dist, this.shellFade, 0.9, EYE_FOV);
  }

  /**
   * ABSOLUTE reset. Cancels any in-flight tween, kills OrbitControls momentum,
   * restores the camera position + target, re-applies the correct distance range
   * and clip planes, and updates the controls. Works even if the camera is in an
   * inconsistent state (NaN, out of range, mid-tween).
   */
  resetView(): void {
    this.tween = null;
    this.releaseControls();

    if (this.inputs.cameraMode === "retinal") {
      // RESET inside the globe → back to the wide posterior-pole overview.
      this.enterRetinalCamera(null, true, 0);
      return;
    }

    // Turn damping off for one update so the forced position is not fought by a
    // residual OrbitControls delta, then restore the user's preference.
    const damping = this.controls.enableDamping;
    this.controls.enableDamping = false;

    this.camera.position.copy(FRONT.clone().multiplyScalar(this.eyeFitDistance()));
    this.shellFade = 1;

    this.controls.target.set(0, 0, 0);
    this.applyModeRange();
    this.camera.near = 0.05;
    this.camera.far = 100;
    this.camera.fov = EYE_FOV;
    this.camera.updateProjectionMatrix();
    this.controls.update(); // clears accumulated deltas while damping is off
    this.controls.enableDamping = damping;
    this.controls.update();
    this.apply();
  }

  /**
   * CENTER — re-centres the retinal composition (macula centred, optic disc
   * lateral) at a comfortable mid distance. It never dives into a macro view.
   */
  centerView(): void {
    if (this.inputs.cameraMode === "retinal") {
      this.enterRetinalCamera(null, false, 0.5);
      return;
    }
    this.startTween(FRONT.clone(), this.eyeFitDistance(), this.shellFade, 0.6, EYE_FOV);
  }

  zoomBy(factor: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const dist = offset.length() || 1;
    const [min, max] = this.modeRange();
    const next = clamp(dist * factor, min, max);
    if (Math.abs(next - dist) < 1e-5) return;
    const retinal = this.inputs.cameraMode === "retinal";
    const toFov = retinal ? this.fovFromDistance(next) : EYE_FOV;
    this.startTween(offset.normalize(), next, this.shellFade, 0.34, toFov);
  }

  getCameraInfo(): string {
    // Distance is measured against the real controls target (same coordinate
    // system OrbitControls uses), so the readout can never drift from the view.
    const offset = this.camera.position.clone().sub(this.controls.target);
    const dist = offset.length() || 1;
    const az = ((Math.atan2(offset.x, offset.z) * 180) / Math.PI + 360) % 360;
    const el = (Math.asin(clamp(offset.y / dist, -1, 1)) * 180) / Math.PI;
    const [min, max] = this.modeRange();
    const denom = max - min || 1;
    // Semantics: 100% = closest allowed (max zoom-in) · 0% = widest allowed.
    const zoom = Math.round(clamp(((max - dist) / denom) * 100, 0, 100));
    return `AZ ${az.toFixed(0)}°  EL ${el.toFixed(0)}°  ·  ${zoom}%`;
  }

  getReadout(): string {
    const base = this.getCameraInfo();
    const point = this.fixedProbePoint ?? this.hoverProbePoint;
    if (point && this.inputs.cameraMode === "retinal") {
      const len = point.length() || 1;
      const x = (point.x / len) * 1.6;
      const y = (point.y / len) * 1.6;
      const fmt = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`;
      return `${base}  ·  X ${fmt(clamp(x, -1, 1))} Y ${fmt(clamp(y, -1, 1))}`;
    }
    return base;
  }

  resize(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  render(): void {
    if (this.disposed) return;
    const dt = this.clock.getDelta();
    const time = this.clock.getElapsedTime();

    if (this.tween) {
      this.tween.t += dt / this.tween.dur;
      const raw = clamp(this.tween.t, 0, 1);
      const e = 1 - Math.pow(1 - raw, 3);
      const dir = this.slerp(this.tween.fromDir, this.tween.toDir, e);
      const radius = lerp(this.tween.fromRadius, this.tween.toRadius, e);
      this.camera.position.copy(dir.multiplyScalar(radius));
      this.controls.target.set(0, 0, 0);
      this.shellFade = lerp(this.tween.fromFade, this.tween.toFade, e);
      this.applyShellFade();
      this.camera.fov = lerp(this.tween.fromFov, this.tween.toFov, e);
      this.camera.updateProjectionMatrix();
      if (raw >= 1) {
        this.tween = null;
        this.applyModeRange();
        const retinal = this.inputs.cameraMode === "retinal";
        this.camera.near = retinal ? 0.03 : 0.05;
        this.camera.far = retinal ? 20 : 100;
        this.camera.updateProjectionMatrix();
        this.releaseControls();
        this.apply();
      }
    }

    this.hotspots.forEach((h) => {
      const isSelected = h.id === this.inputs.selected;
      const isHovered = h.id === this.inputs.hovered;
      h.ring.scale.setScalar(isSelected ? 1.3 : isHovered ? 1.16 : 1);
      h.core.scale.setScalar(isSelected ? 1.25 : 1);
    });

    this.workspaceHotspots.forEach((h) => {
      const isSelected = h.id === this.inputs.selected;
      const isHovered = h.id === this.inputs.hovered;
      h.ring.scale.setScalar(isSelected ? 1.28 : isHovered ? 1.16 : 1);
      h.core.scale.setScalar(isSelected ? 1.3 : 1);
    });

    this.structureMarkers.forEach((m) => {
      const isSelected = m.id === this.inputs.selected;
      const isHovered = m.id === this.inputs.hovered;
      m.ring.scale.setScalar(isSelected ? 1.35 : isHovered ? 1.18 : 1);
      m.core.scale.setScalar(isSelected ? 1.3 : 1);
    });

    if (this.aiGroup.visible) {
      this.aiRings.forEach((r, i) => {
        r.scale.setScalar(1 + Math.sin(time * 1.6 + i) * 0.03);
      });
    }

    if (this.hoverProbe.visible) {
      this.hoverProbe.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
    }
    if (this.fixedProbe.visible) {
      // One-shot lock pulse (~450 ms), then static.
      const elapsed = time - this.lockPulseAt;
      let s = 1;
      if (elapsed >= 0 && elapsed < 0.45) {
        const e = elapsed / 0.45;
        s = 1 + (1 - e) * (1 - e) * 0.85;
      }
      this.fixedProbe.scale.setScalar(s);
    }

    if (this.starfield.visible) this.starfield.rotation.y += dt * 0.01;

    this.controls.update();
    this.enforceCameraSafety();
    if (!this.tween) {
      // FOV follows the orbit radius in retinal mode (dolly-coupled zoom), so the
      // framed area and the HUD readout always move together and the camera can
      // never feel "stuck" — pulling back always recovers the wide overview.
      const retinal = this.inputs.cameraMode === "retinal";
      const dist = this.camera.position.distanceTo(this.controls.target);
      const fov = retinal ? this.fovFromDistance(dist) : EYE_FOV;
      if (Math.abs(this.camera.fov - fov) > 0.01) {
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Per-frame safety net (both modes): the FINAL authority on the camera
   * transform. Guarantees the camera can never get stuck beyond its valid radius,
   * never produces NaN, and never crosses the retinal surface.
   */
  private enforceCameraSafety(): void {
    if (this.tween) return; // the tween already writes valid positions
    const target = this.controls.target;
    if (!Number.isFinite(target.x) || !Number.isFinite(target.y) || !Number.isFinite(target.z)) {
      target.set(0, 0, 0);
    }
    const offset = this.camera.position.clone().sub(target);
    const dist = offset.length();
    const [min, max] = this.modeRange();
    if (!Number.isFinite(dist) || dist < 1e-4) {
      // Degenerate/NaN camera — rebuild a valid position on the last direction.
      const dir = offset;
      if (!Number.isFinite(dir.x) || dir.lengthSq() < 1e-8) dir.copy(FRONT);
      this.camera.position.copy(target).add(dir.normalize().multiplyScalar(min));
      this.controls.update();
      return;
    }
    const safe = clamp(dist, min, max);
    if (Math.abs(safe - dist) > 1e-4) {
      this.camera.position.copy(target).add(offset.multiplyScalar(safe / dist));
      this.controls.update();
    }
  }

  dispose(): void {
    this.disposed = true;
    this.controls.dispose();
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = (mesh as unknown as { material?: THREE.Material | THREE.Material[] }).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    });
    this.textures.forEach((t) => t.dispose());
    this.renderer.dispose();
    const canvas = this.renderer.domElement;
    if (canvas.parentNode === this.container) this.container.removeChild(canvas);
  }

  // ── Internals ──

  private slerp(a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 {
    const av = a.clone().normalize();
    const bv = b.clone().normalize();
    const dot = clamp(av.dot(bv), -1, 1);
    const omega = Math.acos(dot);
    if (omega < 1e-4) return av.multiplyScalar(1 - t).addScaledVector(bv, t).normalize();
    const so = Math.sin(omega);
    const k0 = Math.sin((1 - t) * omega) / so;
    const k1 = Math.sin(t * omega) / so;
    return av.multiplyScalar(k0).addScaledVector(bv, k1).normalize();
  }

  private startTween(toDir: THREE.Vector3, toRadius: number, toFade: number, dur: number, toFov: number): void {
    const fromOffset = this.camera.position.clone().sub(this.controls.target);
    const fromRadius = fromOffset.length() || toRadius;
    this.tween = {
      fromDir: fromOffset.normalize(),
      toDir: toDir.clone().normalize(),
      fromRadius,
      toRadius,
      fromFade: this.shellFade,
      toFade,
      fromFov: this.camera.fov,
      toFov,
      t: 0,
      dur,
    };
    // CAMERA RIG SAFETY — while a cinematic transition owns the transform, user
    // input is suspended so OrbitControls can never fight the tween. It is
    // restored the moment the transition completes (or on any absolute reset).
    this.controls.enabled = false;
    // OrbitControls clamps the radius on every update() — widen the range during
    // the travel so the cinematic tween is never cut short. The correct mode
    // range is restored the moment this tween completes (applyModeRange) or on
    // any absolute reset, so the clamp can never lock the camera.
    this.controls.minDistance = 0.02;
    this.controls.maxDistance = 500;
  }

  /** Restores interactive control after a cinematic transition. */
  private releaseControls(): void {
    this.controls.enabled = true;
  }

  private setPointer(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((clientX - rect.left) / (rect.width || 1)) * 2 - 1,
      -((clientY - rect.top) / (rect.height || 1)) * 2 + 1
    );
  }

  private rayRetina(clientX: number, clientY: number): THREE.Vector3 | null {
    this.setPointer(clientX, clientY);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.retina, false);
    return hits.length ? hits[0].point.clone() : null;
  }

  private placeMarker(group: THREE.Group, point: THREE.Vector3): void {
    const dir = point.clone().normalize();
    group.position.copy(dir.clone().multiplyScalar(R_RETINA - 0.03));
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    group.visible = true;
  }

  private toProbePoint(point: THREE.Vector3): ProbePoint {
    const len = point.length() || 1;
    const nx = (point.x / len) * 1.6;
    const ny = (point.y / len) * 1.6;
    return {
      x: Number(clamp(nx, -1, 1).toFixed(2)),
      y: Number(clamp(ny, -1, 1).toFixed(2)),
      regionId: classifyDirection(point.x, point.y, point.z),
    };
  }

  /**
   * RESPONSIVE CAMERA FIT (Sprint 2.3D).
   *
   * Derives the Whole-Eye / Layers orbit distance from the SINGLE model bounding
   * radius and the LIVE viewport aspect, so the globe always occupies ~65–78% of
   * the limiting dimension — never clipped, never hugging the edges, never dead
   * space. The artistic presets still own the ANGLE; this only owns the safe
   * DISTANCE.
   *
   *   asin(R / D) = coverage · halfFOV   →   D = R / sin(coverage · halfFOV)
   *
   * The LIMITING half-FOV (the smaller of vertical/horizontal) is used so the fit
   * holds on wide desktop AND on tall/narrow viewports alike.
   */
  private eyeFitDistance(): number {
    const vFov = (EYE_FOV * Math.PI) / 180;
    const aspect = this.camera.aspect || 1;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const half = Math.min(vFov, hFov) / 2;
    const dist = EYE_BOUND_RADIUS / Math.sin(clamp(half * EYE_FIT_COVERAGE, 0.01, 1.4));
    return clamp(dist, EYE_MIN, EYE_MAX);
  }

  private modeRange(): [number, number] {
    // Retinal exploration lives INSIDE the globe: the controls target is the
    // globe centre, so distance(target, camera) IS the orbit radius.
    return this.inputs.cameraMode === "retinal" ? [RETINAL_MIN, RETINAL_MAX] : [EYE_MIN, EYE_MAX];
  }

  /**
   * FOV per mode. Inside the globe the concave wall always fills the frustum, so
   * dollying alone barely changes the framed area; coupling FOV to the orbit
   * radius turns the radial range into a real, always-recoverable zoom:
   *   RETINAL_MAX (wide overview) → RETINAL_FOV_OVERVIEW
   *   RETINAL_MIN (macro patch)   → RETINAL_FOV_MACRO
   */
  private fovFromDistance(dist: number): number {
    if (this.inputs.cameraMode !== "retinal") return EYE_FOV;
    const t = clamp((dist - RETINAL_MIN) / (RETINAL_MAX - RETINAL_MIN || 1), 0, 1);
    return lerp(RETINAL_FOV_MACRO, RETINAL_FOV_OVERVIEW, t);
  }

  private applyModeRange(): void {
    if (this.inputs.cameraMode === "retinal") this.applyRetinalLimits();
    else this.applyEyeLimits();
  }

  /** Inside the globe the camera may look in every direction (free orbit). */
  private applyRetinalLimits(): void {
    this.controls.minDistance = RETINAL_MIN;
    this.controls.maxDistance = RETINAL_MAX;
    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI;
    this.controls.minAzimuthAngle = -Infinity;
    this.controls.maxAzimuthAngle = Infinity;
  }

  /** Free 6-DOF orbit — the global eye must be inspectable from every angle. */
  private applyEyeLimits(): void {
    this.controls.minDistance = EYE_MIN;
    this.controls.maxDistance = EYE_MAX;
    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI;
    this.controls.minAzimuthAngle = -Infinity;
    this.controls.maxAzimuthAngle = Infinity;
  }

  /**
   * Workspace limits: zoom is generous but rotation is strongly capped so the
   * camera stays in front of the surface and can never flip behind it.
   */
  private applyWorkspaceLimits(): void {
    this.controls.minDistance = WORKSPACE_MIN;
    this.controls.maxDistance = WORKSPACE_MAX;
    this.controls.minPolarAngle = Math.PI / 2 - WORKSPACE_TILT;
    this.controls.maxPolarAngle = Math.PI / 2 + WORKSPACE_TILT;
    this.controls.minAzimuthAngle = -WORKSPACE_YAW;
    this.controls.maxAzimuthAngle = WORKSPACE_YAW;
  }

  /**
   * RETINAL_WORKSPACE_HOME — the cartesian validation framing: camera directly
   * in front of the concave surface, target at its centre, fixed 45° FOV.
   * Absolute (tween-independent) so HOME is always byte-for-byte reproducible.
   */
  private applyWorkspaceHome(): void {
    this.tween = null;
    const damping = this.controls.enableDamping;
    this.controls.enableDamping = false;

    this.camera.position.copy(WORKSPACE_HOME);
    this.controls.target.copy(WORKSPACE_TARGET);
    this.camera.near = 0.05;
    this.camera.far = 100;
    this.camera.fov = WORKSPACE_FOV;
    this.camera.updateProjectionMatrix();
    this.shellFade = 0;
    this.controls.enablePan = false;
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.applyWorkspaceLimits();
    this.controls.update();
    this.controls.enableDamping = damping;
    this.controls.update();
    this.apply();
  }

  /** Toggles the clipping planes that produce the anatomical cutaway. */
  private applyCutaway(): void {
    const on = this.inputs.cutaway;
    if (on === this.cutawayOn) return;
    this.cutawayOn = on;
    const planes = on ? [this.cutawayPlane] : [];
    this.shellMat.clippingPlanes = planes;
    this.choroidMat.clippingPlanes = planes;
    this.shellMat.needsUpdate = true;
    this.choroidMat.needsUpdate = true;
  }

  /** Applies the live per-layer opacity to the see-through structures. */
  private applyLayerOpacity(): void {
    const op = this.inputs.opacity;
    const f = (v: number) => clamp(v / 100, 0, 1);
    this.choroidMat.opacity = 0.95 * f(op.choroid);
    this.vitreousMat.opacity = 0.12 * f(op.vitreous);
    this.lensMat.opacity = 0.4 * f(op.lens);
    this.irisMat.opacity = f(op.iris);
    this.corneaMat.opacity = 0.24 * f(op.cornea);
    this.applyShellFade();
  }

  /** Independent visibility of every anatomical layer of the globe. */
  private applyVisibility(): void {
    this.eyeGroup.visible = true;
    // The experimental rectangular retinal workspace is deprecated and never shown.
    this.retinalWorkspace.visible = false;
    this.imagingOverlay.visible = false;
    this.starfield.visible = true;

    this.shellMat.visible = this.inputs.layers.sclera;
    this.choroidMat.visible = this.inputs.layers.choroid;
    this.vitreousMat.visible = this.inputs.layers.vitreous;
    this.lensMat.visible = this.inputs.layers.lens;
    this.irisMat.visible = this.inputs.layers.iris;
    this.corneaMat.visible = this.inputs.layers.cornea;
    this.limbusMat.visible = this.inputs.layers.cornea;
    this.pupilMesh.visible = this.inputs.layers.iris;
    this.nerveMat.visible = this.inputs.layers.opticNerve;
    this.vessels.visible = this.inputs.layers.vasculature;
    this.retinaMat.visible = this.inputs.layers.retina;

    this.anatomy.visible = this.inputs.layers.retina;
    this.landmarks.visible = this.inputs.layers.landmarks;
  }

  private applyShellFade(): void {
    this.shellMat.opacity = this.computeShellBase() * this.shellFade * clamp(this.inputs.opacity.sclera / 100, 0, 1);
  }

  private computeShellBase(): number {
    let base = 1;
    switch (this.inputs.viewMode) {
      case "clinical":
        base *= 0.4;
        break;
      case "surface":
        base *= 0.55;
        break;
      case "aiOverlay":
        base *= 0.7;
        break;
      default:
        break;
    }
    return base;
  }

  private apply(): void {
    const vasculatureFocus = this.inputs.selected === "vasculature";

    // ── Lighting rigs (both active — the fundus is visible through the cutaway) ──
    this.eyeLights.visible = true;
    this.retinaLights.visible = true;
    // Internal fill only becomes meaningful once the cutaway exposes the inside.
    // Slightly lifted in cutaway so the sliced sclera / choroid / retina layers
    // stay legible without reading as a fluorescent glow.
    this.internalLight.intensity = this.inputs.cutaway ? 0.42 : 0.12;

    // ── Retinal tissue palette + finish per view mode ──
    const tech = this.inputs.viewMode === "surface";
    const wantedTex = tech ? this.techTex : this.organicTex;
    if (this.retinaMat.map !== wantedTex) {
      this.retinaMat.map = wantedTex;
      this.retinaMat.needsUpdate = true;
    }

    let retinaEmissive = 0.28;
    let retinaEmissiveColor = 0x24110a;
    let retinaTint = 0xffffff;
    let vesselEmissive = 0.5;
    // Deep arterial red — lifted out of near-black so the tree reads clearly on
    // the dark fundus while still looking like tissue, not neon (Sprint 2.3D).
    let vesselColor = 0x7d1e11;

    switch (this.inputs.viewMode) {
      case "surface":
        retinaEmissive = 0.4;
        retinaEmissiveColor = 0x0a2a2c;
        break;
      case "clinical":
        retinaEmissive = 0.2;
        retinaEmissiveColor = 0x1e0a05;
        vesselEmissive = 0.6;
        vesselColor = 0x7a1c12;
        break;
      case "aiOverlay":
        retinaEmissive = 0.4;
        retinaEmissiveColor = 0x2a1208;
        vesselEmissive = 0.9;
        break;
      default:
        break;
    }

    if (vasculatureFocus) {
      // Vascular map: boost the tree, calm the background texture.
      vesselEmissive = Math.min(vesselEmissive + 0.5, 1.6);
      retinaTint = 0x9c9c9c;
      retinaEmissive *= 0.6;
    }

    // Selected structure gains only a very small luminance lift — the anatomy
    // keeps its natural colour (selection is signalled by the HUD, not by paint).
    const selId = this.inputs.selected;
    const boosted = (id: StructureId, v: number) => (selId === id ? v + 0.1 : v);

    this.retinaMat.emissive.setHex(retinaEmissiveColor);
    this.retinaMat.emissiveIntensity = boosted("retina", boosted("peripheral", retinaEmissive));
    this.retinaMat.color.setHex(retinaTint);

    this.vesselsMat.emissive.setHex(0x4a1008);
    this.vesselsMat.color.setHex(vesselColor);

    // ── Vascular LOD by context ──
    // The Whole Eye keeps a clean silhouette: fine tertiary branches are dropped
    // until the user moves past it (cutaway / retina / macula). Nothing is
    // rebuilt — only visibility + material emphasis change.
    const vasOn = this.inputs.layers.vasculature;
    const eyeMode = this.inputs.cameraMode === "eye";
    const showVesselDetail = !(eyeMode && !this.inputs.cutaway);
    this.vesselsDetail.forEach((m) => {
      m.visible = vasOn && showVesselDetail;
    });

    const vesselDeepFocus =
      this.inputs.selected === "macula" ||
      this.inputs.selected === "fovea" ||
      this.inputs.selected === "vasculature";
    let vesselEmissiveFinal = vesselEmissive;
    if (eyeMode && !this.inputs.cutaway) vesselEmissiveFinal *= 0.72; // calmer on the Whole Eye
    if (vesselDeepFocus) vesselEmissiveFinal = Math.min(vesselEmissiveFinal + 0.16, 1.25);

    this.vesselsMat.emissiveIntensity = boosted("vasculature", vesselEmissiveFinal);
    // Venous bed — darker wine, softer highlight, so the contrast stays subtle
    // but never collapses to absolute black.
    this.vesselsVenousMat.color.setHex(0x5c130b);
    this.vesselsVenousMat.emissive.setHex(0x330a06);
    this.vesselsVenousMat.emissiveIntensity = boosted("vasculature", vesselEmissiveFinal * 0.86);

    this.layerMaterials.forEach((l) => {
      l.mat.emissiveIntensity = boosted(l.id, l.base);
    });

    // ── Cutaway, per-layer opacity and visibility ──
    this.applyCutaway();
    this.applyLayerOpacity();
    this.applyVisibility();

    const surfaceMode = this.inputs.viewMode === "surface";
    this.landmarks.scale.setScalar(surfaceMode ? 0.82 : 1);

    // AI overlay (legacy) — only meaningful for retinal regions.
    const sel = this.inputs.selected;
    const isRegionSel = REGIONS.some((r) => r.id === sel);
    const showAi = this.inputs.layers.aiOverlay || this.inputs.viewMode === "aiOverlay";
    this.aiGroup.visible = showAi && isRegionSel;
    if (this.aiGroup.visible && isRegionSel && sel) this.placeAiOverlay(sel as RegionId);

    this.updateHotspotStyles();
    this.updateWorkspaceHotspotStyles();
    this.applyStructureMarkers();
    this.updateStructureMarkerStyles();
    this.updateLeader();
  }

  private updateHotspotStyles(): void {
    this.hotspots.forEach((h) => {
      const isSelected = h.id === this.inputs.selected;
      const isHovered = h.id === this.inputs.hovered;
      const mat = h.ring.material as THREE.MeshBasicMaterial;
      if (isSelected) mat.color.set(0x9ff5ea);
      else if (isHovered) mat.color.set(0xffffff);
      else mat.color.copy(h.accent);
      mat.opacity = isSelected || isHovered ? 1 : 0.85;
      (h.core.material as THREE.MeshBasicMaterial).color.copy(isSelected ? new THREE.Color(0x9ff5ea) : h.accent);
    });
  }

  /** Shows structure hotspots only when their structure is actually reachable. */
  private applyStructureMarkers(): void {
    const shellClear = this.inputs.cutaway || this.inputs.opacity.sclera < 55;
    this.structureMarkers.forEach((m) => {
      const layerVisible = Boolean(this.inputs.layers[m.id as AnatomyLayerId]);
      const visible = layerVisible && (!m.inner || shellClear);
      m.ring.visible = visible;
      m.core.visible = visible;
    });
  }

  private updateStructureMarkerStyles(): void {
    this.structureMarkers.forEach((m) => {
      const isSelected = m.id === this.inputs.selected;
      const isHovered = m.id === this.inputs.hovered;
      const ringMat = m.ring.material as THREE.MeshBasicMaterial;
      const coreMat = m.core.material as THREE.MeshBasicMaterial;
      if (isSelected) ringMat.color.set(0x9ff5ea);
      else if (isHovered) ringMat.color.set(0xffffff);
      else ringMat.color.set(0x13d8e8);
      ringMat.opacity = isSelected || isHovered ? 0.95 : 0.3;
      coreMat.color.copy(ringMat.color);
      coreMat.opacity = isSelected || isHovered ? 1 : 0.6;
    });
  }

  private placeAiOverlay(id: RegionId): void {
    const region = REGIONS.find((r) => r.id === id);
    if (!region) return;
    const dir = this.regionDir(id);
    const pos = dir.clone().multiplyScalar(R_RETINA - 0.03);
    this.aiRings.forEach((ring) => {
      ring.position.copy(pos);
      ring.lookAt(dir.clone().multiplyScalar(2));
    });
  }

  private updateLeader(): void {
    const hotspot = this.hotspots.find((h) => h.id === this.inputs.selected);
    if (!hotspot || !this.inputs.layers.landmarks || this.inputs.cameraMode === "retinal") {
      this.leader.visible = false;
      return;
    }
    this.leader.visible = true;
    const base = hotspot.position.clone();
    const outward = hotspot.normal.clone();
    this.leader.position.copy(base.clone().add(outward.clone().multiplyScalar(0.065)));
    this.leader.quaternion.setFromUnitVectors(UP_AXIS, outward);
  }
}

/**
 * EXPERIMENTAL — open concave retinal workspace surface.
 * Returns a standalone THREE.Group (subdivided, centre-concave plane) that will
 * later replace the in-globe retinal navigation. Not wired to the camera yet.
 */
export function createRetinalWorkspace(): THREE.Group {
  const group = new THREE.Group();
  group.name = "retinalWorkspace";

  const halfW = WORKSPACE_WIDTH / 2;
  const halfH = WORKSPACE_HEIGHT / 2;

  const geometry = new THREE.PlaneGeometry(WORKSPACE_WIDTH, WORKSPACE_HEIGHT, 64, 48);
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  // Simple radial base-colour gradient: centre = moderate red/orange, periphery
  // = darker red. No photographic texture, no complex noise.
  const centerColor = new THREE.Color(0xb0531f);
  const edgeColor = new THREE.Color(0x5c1608);
  const tmp = new THREE.Color();
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const nx = pos.getX(i) / halfW;
    const ny = pos.getY(i) / halfH;
    const r2 = nx * nx + ny * ny;
    pos.setZ(i, WORKSPACE_CURVATURE * r2);
    tmp.copy(centerColor).lerp(edgeColor, smoothstep(0.12, 1.0, Math.min(r2 / 2, 1)));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  pos.needsUpdate = true;
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0,
    side: THREE.DoubleSide,
    emissive: 0x2a0d05,
    emissiveIntensity: 0.24,
  });

  const surface = new THREE.Mesh(geometry, material);
  surface.name = "retinalWorkspaceSurface";
  group.add(surface);

  // Basic debug lighting so the concavity is clearly readable: a soft ambient,
  // a directional key light and an in-front point light that brightens the
  // bowl centre while the rim falls into shade; that gradient IS the bowl look.
  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  const key = new THREE.DirectionalLight(0xffe6c8, 1.5);
  key.position.set(2.2, 2.6, 6.5);
  const core = new THREE.PointLight(0xffb070, 1.1, 26, 1.4);
  core.position.set(0, 0, 4.2);
  group.add(ambient, key, core);

  return group;
}

export { R_RETINA, R_SHELL, EYE_DISTANCE };