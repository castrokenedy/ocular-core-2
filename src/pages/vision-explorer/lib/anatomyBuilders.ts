import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeChoroidTexture, makeIrisTexture, makePupilTexture, makeScleraTexture } from "./sceneTextures";

/**
 * Procedural anatomy builders for the Vision Explorer.
 *
 * Kept framework-agnostic and stateless so the scene manager can compose them.
 * The goal is a *plausible, medical-looking* model — not clinical accuracy — with
 * light geometry (merged vessels, tapered tubes, no heavy assets).
 */

const UP = new THREE.Vector3(0, 1, 0);

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tinyPerp(v: THREE.Vector3): THREE.Vector3 {
  const base = Math.abs(v.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0);
  return new THREE.Vector3().crossVectors(v, base).normalize();
}

// ─────────────────────────────────────────────────────────────
// Eye globe parts (GLOBAL EYE VIEW)
// ─────────────────────────────────────────────────────────────

export interface BuiltMesh {
  mesh: THREE.Mesh;
  material: THREE.Material;
}

/**
 * Sclera: off-white (never pure white), moderately rough, matte — open at the
 * anterior pole where the cornea sits. A very subtle low-frequency radial
 * irregularity keeps it from reading as a perfect mathematical sphere.
 */
export function buildSclera(radius: number): BuiltMesh {
  const material = new THREE.MeshStandardMaterial({
    map: makeScleraTexture(),
    color: 0xe7e0d2,
    roughness: 0.86,
    metalness: 0,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  // The sphere is built with a latitudinal hole at the +Y pole, then rotated so
  // the opening faces the anterior pole (−Z) — the limbus opening where the
  // transparent cornea sits, letting the iris / pupil / lens be seen.
  const opening = 0.5;
  const geo = new THREE.SphereGeometry(radius, 80, 56, 0, Math.PI * 2, opening, Math.PI - opening);

  // Break the "mathematical sphere" look: a gentle, ultra-low-amplitude radial
  // wobble (0.5%) so the globe reads organic without shifting the limbus rim.
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    const wobble = Math.sin(dir.x * 6.3 + 1.2) * Math.sin(dir.y * 5.1) * Math.sin(dir.z * 6.7 - 0.6);
    const r = radius * (1 + wobble * 0.005);
    pos.setXYZ(i, dir.x * r, dir.y * r, dir.z * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 2;
  return { mesh, material };
}

/**
 * Cornea: convex, integrated, glassy frontal cap filling the scleral opening.
 * A PHYSICAL material (clearcoat + ior) is used rather than true `transmission`
 * so the look stays stable next to the other transparent structures — no second
 * transmission pass, no black faces, no sorting regressions.
 */
export function buildCornea(): THREE.Mesh {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xdfeff7,
    roughness: 0.06,
    metalness: 0,
    ior: 1.36,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cap = 1.063;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32, 0, Math.PI * 2, 0, cap), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0, -0.61);
  return mesh;
}

/** Limbus: discreet subtle ring marking the cornea ⇄ sclera junction. */
export function buildLimbus(): THREE.Mesh {
  const material = new THREE.MeshStandardMaterial({
    color: 0x9aa7ab,
    roughness: 0.6,
    metalness: 0,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.012, 12, 72), material);
  mesh.position.set(0, 0, -0.877);
  return mesh;
}

/** Iris: radial-fibre disc facing the viewer (detail lives in the texture). */
export function buildIris(): THREE.Mesh {
  const material = new THREE.MeshStandardMaterial({
    map: makeIrisTexture(),
    color: 0xcdd6d4,
    roughness: 0.58,
    metalness: 0,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.46, 72), material);
  mesh.position.set(0, 0, -0.84);
  return mesh;
}

/**
 * Pupil: a near-black aperture sitting just IN FRONT of the iris plane, with a
 * soft radial gradient so it reads as a deep opening (not a flat black coin).
 */
export function buildPupil(): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({
    map: makePupilTexture(),
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.2, 64), material);
  mesh.position.set(0, 0, -0.847);
  return mesh;
}

// ─────────────────────────────────────────────────────────────
// Optic nerve — organic, tapered, gently curved
// ─────────────────────────────────────────────────────────────

/** Builds a tube whose radius is a function of the arc parameter (taper). */
export function buildTaperedTube(
  curve: THREE.Curve<THREE.Vector3>,
  radius: (t: number) => number,
  tubularSegments: number,
  radialSegments: number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const point = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    curve.getPointAt(t, point);
    const n = frames.normals[i];
    const b = frames.binormals[i];
    const r = radius(t);
    for (let j = 0; j <= radialSegments; j += 1) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = Math.cos(v);
      const nx = cos * n.x + sin * b.x;
      const ny = cos * n.y + sin * b.y;
      const nz = cos * n.z + sin * b.z;
      positions.push(point.x + r * nx, point.y + r * ny, point.z + r * nz);
      uvs.push(t, j / radialSegments);
    }
  }
  for (let i = 1; i <= tubularSegments; i += 1) {
    for (let j = 1; j <= radialSegments; j += 1) {
      const a = (radialSegments + 1) * (i - 1) + (j - 1);
      const b = (radialSegments + 1) * i + (j - 1);
      const c = (radialSegments + 1) * i + j;
      const d = (radialSegments + 1) * (i - 1) + j;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Optic nerve: flared base, organic curvature and progressive taper. */
export function buildNerve(discDir: THREE.Vector3, retinaRadius: number): BuiltMesh {
  const outward = discDir.clone().normalize();
  const perp = tinyPerp(outward);
  const base = outward.clone().multiplyScalar(retinaRadius * 0.98);

  const p0 = base.clone();
  const p1 = base.clone().addScaledVector(outward, 0.2).addScaledVector(perp, 0.02);
  const p2 = base.clone().addScaledVector(outward, 0.46).addScaledVector(perp, 0.09);
  const p3 = base.clone().addScaledVector(outward, 0.78).addScaledVector(perp, 0.19);
  const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3], false, "catmullrom", 0.5);

  const radius = (t: number) => {
    const flare = Math.exp(-t * 14) * 0.05; // soft base flare
    return 0.055 + 0.075 * (1 - t) + flare;
  };
  const geo = buildTaperedTube(curve, radius, 40, 20);

  const material = new THREE.MeshStandardMaterial({
    color: 0xd6cdbd,
    emissive: 0x2a241b,
    emissiveIntensity: 0.3,
    roughness: 0.94,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, material);
  return { mesh, material };
}

// ─────────────────────────────────────────────────────────────
// Vascular tree — 4 arcades emerging from the optic disc
// ─────────────────────────────────────────────────────────────

export function buildVessels(discDir: THREE.Vector3, retinaRadius: number, mirrorX = false): BuiltMesh {
  const material = new THREE.MeshStandardMaterial({
    color: 0x5e1009,
    emissive: 0x3c0f08,
    emissiveIntensity: 0.45,
    roughness: 0.5,
    metalness: 0,
  });

  const origin = discDir.clone().normalize();
  const rnd = mulberry32(90210);
  const geos: THREE.BufferGeometry[] = [];

  const walk = (startDir: THREE.Vector3, tangent: THREE.Vector3, depth: number, radius: number): void => {
    const steps = 4 + (3 - depth);
    const stepAngle = 0.115;
    const dirs: THREE.Vector3[] = [startDir.clone()];
    let cur = startDir.clone();
    let mom = tangent.clone().normalize();

    for (let i = 0; i < steps; i += 1) {
      const radial = cur.clone().normalize();
      const t = mom.clone().sub(radial.clone().multiplyScalar(mom.dot(radial)));
      if (t.lengthSq() < 1e-8) break;
      t.normalize();
      const axis = new THREE.Vector3().crossVectors(radial, t).normalize();
      t.applyAxisAngle(axis, (rnd() - 0.5) * 0.8).normalize();
      const next = cur
        .clone()
        .multiplyScalar(Math.cos(stepAngle))
        .addScaledVector(t, Math.sin(stepAngle))
        .normalize();
      mom.copy(t);
      cur = next;
      dirs.push(cur.clone());
    }

    const surfaceR = retinaRadius - 0.016 - depth * 0.003;
    const pts = dirs.map((d) => d.clone().multiplyScalar(surfaceR));
    const curve = new THREE.CatmullRomCurve3(pts);
    const radialSegments = depth === 0 ? 7 : depth === 1 ? 6 : depth === 2 ? 5 : 4;
    geos.push(new THREE.TubeGeometry(curve, Math.max(8, pts.length * 3), radius, radialSegments, false));

    if (depth >= 3) return;
    const endDir = dirs[dirs.length - 1];
    const endTangent = mom.clone().normalize();
    const radial = endDir.clone().normalize();
    const bendAxis = new THREE.Vector3().crossVectors(radial, endTangent).normalize();
    const children = depth === 0 ? 2 : 2;
    for (let b = 0; b < children; b += 1) {
      const sign = b === 0 ? 1 : -1;
      const spread = 0.4 + rnd() * 0.22;
      const child = endTangent.clone().applyAxisAngle(bendAxis, sign * spread).normalize();
      walk(endDir.clone(), child, depth + 1, radius * (0.58 + rnd() * 0.06));
    }
  };

  // Arcade tangents relative to the disc: temporal = +X, nasal = -X.
  const worldDirs = [
    new THREE.Vector3(1, 1, 0).normalize(), // superior temporal
    new THREE.Vector3(1, -1, 0).normalize(), // inferior temporal
    new THREE.Vector3(-1, 1, 0).normalize(), // superior nasal
    new THREE.Vector3(-1, -1, 0).normalize(), // inferior nasal
    new THREE.Vector3(1, 0.25, 0).normalize(), // macular branch
    new THREE.Vector3(-0.35, -1, 0).normalize(), // inferior small
  ];

  // Lateralidade: on OS the whole composition mirrors in X, so the temporal /
  // nasal arcades swap sides to stay anatomically coherent with the disc.
  const arcadeDirs = mirrorX ? worldDirs.map((d) => new THREE.Vector3(-d.x, d.y, d.z)) : worldDirs;

  arcadeDirs.forEach((d, i) => {
    // Project onto the tangent plane at the disc so vessels hug the surface.
    const flat = d.clone().sub(origin.clone().multiplyScalar(d.dot(origin))).normalize();
    if (flat.lengthSq() < 1e-6) flat.copy(tinyPerp(origin));
    const trunkRadius = i < 4 ? (i % 2 === 0 ? 0.0145 : 0.012) : 0.0075;
    walk(origin.clone(), flat, 0, trunkRadius);
  });

  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());

  const mesh = new THREE.Mesh(merged ?? new THREE.BufferGeometry(), material);
  return { mesh, material };
}

// ─────────────────────────────────────────────────────────────
// Inner globe shells — choroid, vitreous, crystalline lens
// ─────────────────────────────────────────────────────────────

/** Choroid — dark, vascularised shell immediately inside the sclera. */
export function buildChoroid(radius: number): BuiltMesh {
  const material = new THREE.MeshStandardMaterial({
    map: makeChoroidTexture(),
    color: 0xd8b0a2,
    emissive: 0x2a0805,
    emissiveIntensity: 0.32,
    roughness: 0.92,
    metalness: 0,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 72, 52), material);
  mesh.renderOrder = 0;
  return { mesh, material };
}

/** Vitreous — a nearly imperceptible gel; it must never tint or dominate. */
export function buildVitreous(radius: number): BuiltMesh {
  const material = new THREE.MeshStandardMaterial({
    color: 0xcfe9f0,
    emissive: 0x0a1a20,
    emissiveIntensity: 0.1,
    roughness: 0.14,
    metalness: 0,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 34), material);
  mesh.renderOrder = 1;
  return { mesh, material };
}

/**
 * Crystalline lens — a TRUE biconvex body: two spherical caps of different
 * curvature (steeper anterior, flatter posterior) sharing a thin equatorial
 * edge. Slightly warm/yellowish and translucent; visible in cutaway without
 * dominating the scene.
 */
export function buildLens(): BuiltMesh {
  const material = new THREE.MeshStandardMaterial({
    color: 0xe9e2c6,
    emissive: 0x1a1608,
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const edge = 0.3; // equatorial radius
  const capAnterior = 0.34; // radius of curvature (anterior — more curved)
  const capPosterior = 0.52; // radius of curvature (posterior — flatter)
  const rimA = Math.sqrt(Math.max(0, capAnterior * capAnterior - edge * edge));
  const rimP = Math.sqrt(Math.max(0, capPosterior * capPosterior - edge * edge));
  const hAnterior = (rho: number) => Math.sqrt(Math.max(0, capAnterior * capAnterior - rho * rho)) - rimA;
  const hPosterior = (rho: number) => Math.sqrt(Math.max(0, capPosterior * capPosterior - rho * rho)) - rimP;

  const geo = new THREE.SphereGeometry(1, 48, 32);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const u = Math.min(1, Math.hypot(v.x, v.y));
    const rho = edge * u;
    const front = v.z < 0;
    const h = front ? hAnterior(rho) : hPosterior(rho);
    if (u < 1e-4) {
      pos.setXYZ(i, 0, 0, front ? -h : h);
    } else {
      pos.setXYZ(i, (v.x / u) * rho, (v.y / u) * rho, front ? -h : h);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(0, 0, -0.56);
  mesh.renderOrder = 3;
  return { mesh, material };
}