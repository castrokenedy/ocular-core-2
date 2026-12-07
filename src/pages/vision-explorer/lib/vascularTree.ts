import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildTaperedTube, mulberry32 } from "./anatomyBuilders";

/**
 * Retinal VASCULAR TREE (Sprint 2.3C).
 *
 * Replaces the old straight "cord" vascularisation with a hierarchical,
 * surface-adherent tree: every sample is projected onto the CURVED retinal
 * surface through the SHARED helper `getRetinalSurfaceSample(dir, offset)` — no
 * parallel coordinate system is invented here. The four primary arcades emerge
 * from the optic disc using the anchors prepared in 2.3B
 * (`opticDiscVascularAnchors(eye)`).
 *
 * Design rules encoded below:
 *  - vessels walk the sphere along great-circle steps and are re-projected onto
 *    the retina at every sample → they can never cross the vitreous;
 *  - a FOVEAL AVOIDANCE steering pushes trunks away from the foveal zone (the
 *    avoidance radius scales with the local calibre, so big trunks contour the
 *    macula while small branches may approach the perifoveal region);
 *  - progressive TAPERING by depth (trunk → primary → secondary → tertiary);
 *  - two subtle behaviours: brighter arterial red vs darker venous wine;
 *  - fully DETERMINISTIC (seeded mulberry32) — the same anatomy survives reload,
 *    Back/Reset and theme changes;
 *  - geometry is MERGED into a handful of meshes (core vs tertiary detail) so
 *    the LOD toggle never adds draw calls per branch.
 */

const UP = new THREE.Vector3(0, 1, 0);

/** Trunk calibre at the optic disc (world units — the globe has radius ≈ 0.95). */
const TRUNK_RADIUS = 0.0135;
/** Calibre multiplier per hierarchy level (progressive tapering). */
const CHILD_RATIO = 0.64;
/** Angular step along the great circle at each sample (radians). */
const STEP_BASE = 0.1;
/** Deepest hierarchy: TRUNK → PRIMARY → SECONDARY → TERTIARY. */
const MAX_DEPTH = 3;
/** Foveal avoidance radius measured at the trunk calibre (radians). */
const BASE_AVOID = 0.3;
/** How far the vessel rides above the retina (toward the vitreous side). */
const VESSEL_OFFSET = 0.012;

export interface VascularSample {
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

export interface VascularAnchorPoint {
  id: string;
  dir: [number, number, number];
}

export interface VascularTreeOptions {
  /** Unit direction of the optic disc on the globe. */
  discDir: THREE.Vector3;
  /** Disc quadrant origins (from opticDiscVascularAnchors). */
  anchors: VascularAnchorPoint[];
  /** Temporal reference (macula) — points the arcades the correct way. */
  maculaDir: THREE.Vector3;
  /** Fovea direction — the region every trunk must avoid. */
  foveaDir: THREE.Vector3;
  /** Shared retinal surface sampler (never a parallel coordinate system). */
  surface: (dir: THREE.Vector3, offset: number) => VascularSample;
  /** Handedness: +1 for OD, −1 for OS, so the curl mirrors with the eye. */
  hand: number;
}

export interface VascularTree {
  group: THREE.Group;
  arterialMaterial: THREE.MeshStandardMaterial;
  venousMaterial: THREE.MeshStandardMaterial;
  /** Tertiary meshes — hidden on the Whole Eye LOD. */
  detailMeshes: THREE.Mesh[];
  /** Every vessel mesh (drives the global vasculature toggle). */
  allMeshes: THREE.Mesh[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function tangentFallback(v: THREE.Vector3): THREE.Vector3 {
  const base = Math.abs(v.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0);
  return new THREE.Vector3().crossVectors(v, base).normalize();
}

interface GrowContext {
  foveaDir: THREE.Vector3;
  surface: (dir: THREE.Vector3, offset: number) => VascularSample;
  rnd: () => number;
  core: THREE.BufferGeometry[];
  detail: THREE.BufferGeometry[];
}

/**
 * Grows one vessel segment (geodesic walk on the sphere) and recurses into its
 * children. Every sample is re-projected onto the retina, so the tube always
 * hugs the curved surface regardless of how the path bends.
 */
function growArcade(
  ctx: GrowContext,
  startDir: THREE.Vector3,
  heading: THREE.Vector3,
  depth: number,
  radius: number,
  curl: number
): void {
  const { foveaDir, surface, rnd } = ctx;

  const steps = depth === 0 ? 7 : depth === 1 ? 6 : depth === 2 ? 5 : 4;

  let cur = startDir.clone().normalize();
  let mom = heading.clone();
  mom.sub(cur.clone().multiplyScalar(mom.dot(cur)));
  if (mom.lengthSq() < 1e-8) mom.copy(tangentFallback(cur));
  mom.normalize();

  const dirs: THREE.Vector3[] = [cur.clone()];

  // Larger vessels keep further from the fovea; fine branches may approach it.
  const avoid = BASE_AVOID * clamp(radius / TRUNK_RADIUS, 0.16, 1.2);
  const minCos = Math.cos(avoid);

  for (let i = 0; i < steps; i += 1) {
    const step = STEP_BASE * (0.85 + rnd() * 0.3);

    // Advance along the great circle and parallel-transport the momentum.
    const next = cur.clone().multiplyScalar(Math.cos(step)).addScaledVector(mom, Math.sin(step)).normalize();
    const transported = mom
      .clone()
      .multiplyScalar(Math.cos(step))
      .addScaledVector(cur, -Math.sin(step))
      .normalize();
    // Organic curl about the radial axis at the new point (stays tangential).
    transported.applyAxisAngle(next, curl + (rnd() - 0.5) * 0.22).normalize();

    // FOVEAL AVOIDANCE — bend away whenever the path drifts into the foveal zone.
    const dotF = next.dot(foveaDir);
    if (dotF > minCos) {
      const away = foveaDir.clone().sub(next.clone().multiplyScalar(foveaDir.dot(next)));
      if (away.lengthSq() > 1e-8) {
        away.normalize().negate();
        const k = clamp((dotF - minCos) / (1 - minCos + 1e-4), 0, 1);
        transported.lerp(away, k * 0.7).normalize();
      }
    }

    cur = next;
    mom = transported;
    dirs.push(cur.clone());
  }

  // Project every sample back onto the retina and build a tapered tube.
  const offset = -(VESSEL_OFFSET + depth * 0.0015);
  const pts = dirs.map((d) => surface(d, offset).position);
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  const radialSegments = depth === 0 ? 7 : depth === 1 ? 6 : depth === 2 ? 5 : 4;
  const taper = (t: number) => radius * (1 - t * 0.16);
  const geo = buildTaperedTube(curve, taper, Math.max(8, dirs.length * 3), radialSegments);
  if (depth >= 2) ctx.detail.push(geo);
  else ctx.core.push(geo);

  if (depth >= MAX_DEPTH) return;

  // Bifurcation — varied angle / length / calibre, never a perfect Y.
  const endDir = cur.clone();
  const endTangent = mom.clone().normalize();
  const axis = new THREE.Vector3().crossVectors(endDir, endTangent);
  if (axis.lengthSq() < 1e-8) axis.copy(tangentFallback(endDir));
  axis.normalize();

  const children = depth === 0 ? 2 : rnd() < 0.3 ? 3 : 2;
  for (let b = 0; b < children; b += 1) {
    let angle: number;
    if (b === 0) angle = 0.4 + rnd() * 0.3;
    else if (b === 1) angle = -(0.4 + rnd() * 0.3);
    else angle = (rnd() - 0.5) * 0.3; // rare near-straight small branch
    const childHeading = endTangent.clone().applyAxisAngle(axis, angle).normalize();
    const childCurl = curl * (0.7 + rnd() * 0.5) + (angle > 0 ? 1 : -1) * (rnd() - 0.5) * 0.14;
    growArcade(
      ctx,
      endDir,
      childHeading,
      depth + 1,
      radius * (CHILD_RATIO + (rnd() - 0.5) * 0.1),
      childCurl
    );
  }
}

interface GrowTreeParams {
  disc: THREE.Vector3;
  anchors: VascularAnchorPoint[];
  foveaDir: THREE.Vector3;
  surface: (dir: THREE.Vector3, offset: number) => VascularSample;
  seed: number;
  radiusScale: number;
  hand: number;
  twist: number;
}

/** Grows all four arcades of one vascular bed (arterial or venous). */
function growTree(params: GrowTreeParams): { core: THREE.BufferGeometry[]; detail: THREE.BufferGeometry[] } {
  const ctx: GrowContext = {
    foveaDir: params.foveaDir.clone().normalize(),
    surface: params.surface,
    rnd: mulberry32(params.seed),
    core: [],
    detail: [],
  };

  // Per-quadrant curl: superior temporal, inferior temporal, superior nasal,
  // inferior nasal. Mirrored by `hand` so OS is coherent, never a copied tree.
  const quadrantCurl = [-0.13, 0.13, 0.09, -0.09];

  params.anchors.forEach((anchor, i) => {
    const startDir = new THREE.Vector3(anchor.dir[0], anchor.dir[1], anchor.dir[2]).normalize();

    // Heading = in-surface direction from the disc towards the anchor quadrant.
    let heading = startDir
      .clone()
      .sub(params.disc.clone().multiplyScalar(startDir.dot(params.disc)));
    if (heading.lengthSq() < 1e-8) heading.copy(tangentFallback(startDir));
    heading.normalize();
    // Small twist so the arterial and venous beds run side by side (never merged).
    heading.applyAxisAngle(startDir, params.twist).normalize();

    const curl = quadrantCurl[i % quadrantCurl.length] * params.hand;
    const trunkRadius = TRUNK_RADIUS * params.radiusScale * (i % 2 === 0 ? 1 : 0.9);
    growArcade(ctx, startDir, heading, 0, trunkRadius, curl);
  });

  return { core: ctx.core, detail: ctx.detail };
}

function mergeOrEmpty(list: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (!list.length) return null;
  const merged = mergeGeometries(list, false);
  list.forEach((g) => g.dispose());
  return merged;
}

/**
 * Builds the full retinal vascular tree (arterial + venous) and merges it into a
 * small set of meshes: an opaque CORE (trunk/primary/secondary) and a separate
 * DETAIL set (tertiary) so the Whole-Eye LOD can drop the finest branches.
 */
export function buildVascularTree(options: VascularTreeOptions): VascularTree {
  const disc = options.discDir.clone().normalize();

  const arterialMaterial = new THREE.MeshStandardMaterial({
    // Deep arterial red — never near-black; a lowish roughness gives a single
    // discreet specular highlight so the tubes read as vascular tissue with
    // volume instead of flat dark cords (Sprint 2.3D polish).
    color: 0x8a2416,
    emissive: 0x4a1008,
    emissiveIntensity: 0.46,
    roughness: 0.5,
    metalness: 0,
  });
  const venousMaterial = new THREE.MeshStandardMaterial({
    // Darker wine for the venous bed — clearly distinct but still legible.
    color: 0x571009,
    emissive: 0x320a06,
    emissiveIntensity: 0.4,
    roughness: 0.54,
    metalness: 0,
  });

  const arterial = growTree({
    disc,
    anchors: options.anchors,
    foveaDir: options.foveaDir,
    surface: options.surface,
    seed: 0x51a3,
    radiusScale: 0.9,
    hand: options.hand,
    twist: 0.07 * options.hand,
  });
  const venous = growTree({
    disc,
    anchors: options.anchors,
    foveaDir: options.foveaDir,
    surface: options.surface,
    seed: 0x9c17,
    radiusScale: 1.12,
    hand: options.hand,
    twist: -0.06 * options.hand,
  });

  const group = new THREE.Group();
  group.name = "retinalVessels";
  const allMeshes: THREE.Mesh[] = [];
  const detailMeshes: THREE.Mesh[] = [];

  const addBed = (
    bed: { core: THREE.BufferGeometry[]; detail: THREE.BufferGeometry[] },
    material: THREE.MeshStandardMaterial
  ) => {
    const coreGeo = mergeOrEmpty(bed.core);
    if (coreGeo) {
      const mesh = new THREE.Mesh(coreGeo, material);
      mesh.renderOrder = 1;
      group.add(mesh);
      allMeshes.push(mesh);
    }
    const detailGeo = mergeOrEmpty(bed.detail);
    if (detailGeo) {
      const mesh = new THREE.Mesh(detailGeo, material);
      mesh.renderOrder = 1;
      group.add(mesh);
      allMeshes.push(mesh);
      detailMeshes.push(mesh);
    }
  };

  addBed(arterial, arterialMaterial);
  addBed(venous, venousMaterial);

  return { group, arterialMaterial, venousMaterial, detailMeshes, allMeshes };
}