import * as THREE from "three";

/**
 * Procedural canvas textures for the Vision Explorer engine.
 *
 * Everything is generated in-memory (no external image assets) so the module
 * stays light and works offline for the pitch. The textures carry the *hue* of
 * the retinal tissue, while Three.js materials handle lighting / roughness, so
 * the surface still reads as real geometry (never a flat wallpaper).
 */

export interface RetinaPalette {
  /** Macular / central tone. */
  core: string;
  /** Mid-periphery tone. */
  mid: string;
  /** Far-periphery tone. */
  rim: string;
  /** Soft blotch overlay tones (rgba bases without alpha). */
  blotchLight: string;
  blotchDark: string;
  /** Fine speckle colour base (rgb). */
  speckle: string;
  /** Faint vessel-bed streaks (rgb). */
  vessel: string;
}

/** Warm, organic fundus tissue — burnt orange / copper / reddish-brown. */
export const ORGANIC_PALETTE: RetinaPalette = {
  core: "#a9572e",
  mid: "#823a24",
  rim: "#38130b",
  blotchLight: "255,198,150",
  blotchDark: "34,10,5",
  speckle: "240,206,178",
  vessel: "120,42,28",
};

/** Colder, technical reading used by the SURFACE view mode. */
export const TECH_PALETTE: RetinaPalette = {
  core: "#2a6f70",
  mid: "#1a4d54",
  rim: "#07242c",
  blotchLight: "150,232,224",
  blotchDark: "6,26,32",
  speckle: "180,238,230",
  vessel: "40,120,116",
};

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext("2d") };
}

function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

/**
 * Retinal surface texture: radial luminance falloff + low-frequency organic
 * mottling + fine speckle + very faint radial vessel-bed streaks. The result
 * multiplies the material colour, so it stays tint-able per view mode.
 */
export function makeRetinaTexture(palette: RetinaPalette, seed = 7): THREE.CanvasTexture {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size);
  if (ctx) {
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.03, size * 0.5, size * 0.5, size * 0.62);
    grad.addColorStop(0, palette.core);
    grad.addColorStop(0.52, palette.mid);
    grad.addColorStop(1, palette.rim);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const rnd = makeRng(seed);

    // Low-frequency blotches — soft tonal variation of the tissue.
    for (let i = 0; i < 30; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = size * (0.06 + rnd() * 0.18);
      const a = 0.04 + rnd() * 0.06;
      const light = rnd() > 0.5;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(${light ? palette.blotchLight : palette.blotchDark},${a})`);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chromatic variation — low-frequency patches that shift the tissue between
    // copper, burnt orange and reddish-brown so the surface never reads as one
    // flat orange. Kept additive/soft: it modulates hue, not luminance.
    const tints = ["190,96,44", "150,66,38", "214,132,72", "112,44,28"];
    for (let i = 0; i < 22; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = size * (0.08 + rnd() * 0.22);
      const a = 0.05 + rnd() * 0.07;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(${tints[Math.floor(rnd() * tints.length)]},${a})`);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = size * 0.006;
    for (let i = 0; i < 46; i += 1) {
      const a = rnd() * Math.PI * 2;
      const len = size * (0.16 + rnd() * 0.34);
      ctx.strokeStyle = `rgba(${palette.vessel},${0.05 + rnd() * 0.06})`;
      ctx.beginPath();
      const cx = size * 0.5;
      const cy = size * 0.5;
      ctx.moveTo(cx, cy);
      const mx = cx + Math.cos(a + 0.25) * len * 0.5;
      const my = cy + Math.sin(a + 0.25) * len * 0.5;
      ctx.quadraticCurveTo(mx, my, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }

    // Fine organic speckle.
    for (let i = 0; i < 9000; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = rnd() * 1.35;
      const a = 0.012 + rnd() * 0.045;
      ctx.fillStyle = `rgba(${palette.speckle},${a})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.6);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Iris — a natural (desaturated blue/gray-green) iris built from many thin
 * radial fibres of varying length and tone, a lighter collarette ring, a darker
 * pupillary zone and a dark limbal rim, plus a bit of organic irregularity so it
 * never reads as a flat painted disc.
 */
export function makeIrisTexture(): THREE.CanvasTexture {
  const size = 768;
  const { canvas, ctx } = makeCanvas(size);
  if (ctx) {
    const c = size / 2;
    // Base body — muted slate teal (never saturated).
    ctx.fillStyle = "#5b6c6b";
    ctx.fillRect(0, 0, size, size);

    const rnd = makeRng(7311);

    // Radial fibre field: strands start near the pupillary margin and sweep
    // outward with organic length / curvature / tonal variation.
    for (let i = 0; i < 2600; i += 1) {
      const a = (i / 2600) * Math.PI * 2 + (rnd() - 0.5) * 0.06;
      const r0 = c * (0.2 + rnd() * 0.12);
      const r1 = c * (0.42 + rnd() * 0.58);
      const tone = 92 + Math.floor(rnd() * 74);
      const g = tone + 12 + Math.floor(rnd() * 22);
      const b = tone + 8 + Math.floor(rnd() * 20);
      ctx.strokeStyle = `rgba(${tone - 16},${g},${b},${0.05 + rnd() * 0.2})`;
      ctx.lineWidth = 0.5 + rnd() * 1.7;
      const bend = (rnd() - 0.5) * 0.18;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      const mx = c + Math.cos(a + bend) * (r0 + r1) * 0.5;
      const my = c + Math.sin(a + bend) * (r0 + r1) * 0.5;
      ctx.quadraticCurveTo(mx, my, c + Math.cos(a) * r1, c + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Lighter collarette ring between the pupillary zone and the body.
    const collarette = ctx.createRadialGradient(c, c, c * 0.2, c, c, c * 0.56);
    collarette.addColorStop(0, "rgba(158,176,176,0)");
    collarette.addColorStop(0.42, "rgba(158,176,176,0.2)");
    collarette.addColorStop(1, "rgba(126,146,148,0)");
    ctx.fillStyle = collarette;
    ctx.fillRect(0, 0, size, size);

    // Pupillary zone — darker immediately around the pupil (collarette shadow).
    const inner = ctx.createRadialGradient(c, c, 0, c, c, c * 0.44);
    inner.addColorStop(0, "rgba(6,10,12,0.96)");
    inner.addColorStop(0.6, "rgba(8,14,16,0.5)");
    inner.addColorStop(1, "rgba(8,14,16,0)");
    ctx.fillStyle = inner;
    ctx.fillRect(0, 0, size, size);

    // Limbal ring — dark rim anchoring the iris to the globe.
    const outer = ctx.createRadialGradient(c, c, c * 0.7, c, c, c);
    outer.addColorStop(0, "rgba(5,10,12,0)");
    outer.addColorStop(0.72, "rgba(5,10,12,0.5)");
    outer.addColorStop(1, "rgba(4,8,10,0.96)");
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, size, size);

    // Fine organic irregularity (crypts / freckles) to break the radial order.
    for (let i = 0; i < 1100; i += 1) {
      const a = rnd() * Math.PI * 2;
      const r = c * (0.22 + rnd() * 0.74);
      const rad = size * (0.0018 + rnd() * 0.006);
      ctx.fillStyle = `rgba(${rnd() > 0.5 ? "212,222,220" : "12,20,22"},${0.03 + rnd() * 0.07})`;
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Pupil — a near-black aperture with a soft radial falloff so the opening reads
 * as DEPTH (darkest at the centre, easing slightly toward the collarette)
 * instead of a flat black coin pasted on the iris.
 */
export function makePupilTexture(): THREE.CanvasTexture {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  if (ctx) {
    const c = size / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "#020405");
    g.addColorStop(0.68, "#04080b");
    g.addColorStop(0.88, "#091216");
    g.addColorStop(1, "#16262b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sclera — off-white with very subtle warm mottling (never pure white). */
export function makeScleraTexture(): THREE.CanvasTexture {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size);
  if (ctx) {
    ctx.fillStyle = "#e7e0d3";
    ctx.fillRect(0, 0, size, size);
    const rnd = makeRng(99);
    for (let i = 0; i < 40; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = size * (0.05 + rnd() * 0.16);
      const a = 0.03 + rnd() * 0.05;
      const warm = rnd() > 0.5;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(${warm ? "214,196,178" : "246,243,238"},${a})`);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Faint episcleral vessels (very subtle pink hints).
    ctx.lineWidth = 1;
    for (let i = 0; i < 30; i += 1) {
      const a = rnd() * Math.PI * 2;
      const len = size * (0.1 + rnd() * 0.4);
      ctx.strokeStyle = `rgba(196,140,132,${0.05 + rnd() * 0.06})`;
      ctx.beginPath();
      const x = rnd() * size;
      const y = rnd() * size;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Choroid — the dark, heavily vascularised layer between the sclera and the
 * retina. Deep wine-red / maroon base (#4B1716 → #67201B → #7A2B21) broken up by
 * soft vascular mottling and faint branching streaks so it never reads as one
 * flat colour; subtle on the Whole Eye, clearly identifiable in the Cutaway.
 */
export function makeChoroidTexture(): THREE.CanvasTexture {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size);
  if (ctx) {
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.05, size * 0.5, size * 0.5, size * 0.62);
    grad.addColorStop(0, "#7a2b21");
    grad.addColorStop(0.5, "#67201b");
    grad.addColorStop(1, "#4b1716");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const rnd = makeRng(4242);

    // Soft vascular mottling — low-frequency tonal variation of the layer.
    for (let i = 0; i < 60; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = size * (0.05 + rnd() * 0.2);
      const a = 0.05 + rnd() * 0.08;
      const warm = rnd() > 0.42;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(${warm ? "150,58,42" : "38,12,11"},${a})`);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faint choroidal vessel streaks — a subtle branching read, not a full tree.
    ctx.lineWidth = size * 0.004;
    for (let i = 0; i < 90; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      const a = rnd() * Math.PI * 2;
      const len = size * (0.05 + rnd() * 0.2);
      ctx.strokeStyle = `rgba(${rnd() > 0.5 ? "138,58,42" : "40,13,12"},${0.05 + rnd() * 0.08})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(a + 0.4) * len * 0.5,
        y + Math.sin(a + 0.4) * len * 0.5,
        x + Math.cos(a) * len,
        y + Math.sin(a) * len
      );
      ctx.stroke();
    }

    // Extremely subtle speckle only — no neon, no glow.
    for (let i = 0; i < 5000; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      ctx.fillStyle = `rgba(120,44,32,${0.01 + rnd() * 0.03})`;
      ctx.beginPath();
      ctx.arc(x, y, rnd() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.4, 1.4);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Optic disc overlay — a soft-edged, slightly vertical oval (cream / pale yellow
 * / pale pink) with a discreet central cup so it reads as part of the retinal
 * tissue with DEPTH, never a bright perfect circle. Transparent outside the rim.
 */
export function makeOpticDiscTexture(): THREE.CanvasTexture {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size);
  if (ctx) {
    const c = size / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.scale(0.86, 1); // slightly taller than wide → vertical oval
    // Body gradient: pale cream core easing to a soft pink-cream rim, then out.
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, c);
    g.addColorStop(0, "rgba(242,230,194,0.96)");
    g.addColorStop(0.45, "rgba(232,210,160,0.94)");
    g.addColorStop(0.68, "rgba(224,192,158,0.9)");
    g.addColorStop(0.84, "rgba(224,170,160,0.5)");
    g.addColorStop(1, "rgba(224,170,160,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, c, 0, Math.PI * 2);
    ctx.fill();

    // Central cup — a slightly warmer/greyer depression, never exaggerated.
    const cup = ctx.createRadialGradient(0, 0, 0, 0, 0, c * 0.42);
    cup.addColorStop(0, "rgba(198,168,124,0.85)");
    cup.addColorStop(0.55, "rgba(210,178,132,0.5)");
    cup.addColorStop(1, "rgba(214,182,138,0)");
    ctx.fillStyle = cup;
    ctx.beginPath();
    ctx.arc(0, 0, c * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Very faint organic irregularity so the rim is never a clean circle.
    const rnd = makeRng(88);
    for (let i = 0; i < 260; i += 1) {
      const a = rnd() * Math.PI * 2;
      const r = c * (0.82 + rnd() * 0.16);
      ctx.fillStyle = `rgba(${rnd() > 0.5 ? "236,220,180" : "214,186,150"},${0.02 + rnd() * 0.05})`;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, size * (0.004 + rnd() * 0.01), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft radial blob (opaque centre → transparent rim) for macula / disc overlays. */export function makeSoftBlobTexture(): THREE.CanvasTexture {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  if (ctx) {
    const c = size / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.5, "rgba(255,255,255,0.62)");
    g.addColorStop(0.82, "rgba(255,255,255,0.16)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}