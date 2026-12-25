import { mulberry32, TAU, type Vec3 } from './math';

export type OrbitDef = {
  c: Vec3;
  u: Vec3;
  v: Vec3;
  radius: number;
  phase: number;
  speed: number;
};

export type SceneBlock = {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  tone: number;
  mark: number;
  seed: number;
  rx: number;
  ry: number;
  rz: number;
  srx: number;
  sry: number;
  srz: number;
  bob: number;
  bobSpeed: number;
  bobPhase: number;
  orbit: OrbitDef | null;
  glitch: number;
  missing: number;
};

export type SceneData = {
  blocks: SceneBlock[];
  lines: Float32Array<ArrayBuffer>;
  dust: Float32Array<ArrayBuffer>;
  glows: Float32Array<ArrayBuffer>;
};

type BlockInput = Partial<SceneBlock>;

export function buildScene(quality: 'low' | 'high' = 'high'): SceneData {
  const rng = mulberry32(0xc40a05);
  const R = (a = 0, b = 1) => a + (b - a) * rng();
  const blocks: SceneBlock[] = [];
  const lineOut: number[] = [];
  const dustOut: number[] = [];
  const glowOut: number[] = [];
  const low = quality === 'low';

  const tonePick = (w0: number, w1: number) => {
    const r = rng();
    return r < w0 ? 0 : r < w0 + w1 ? 1 : 2;
  };

  function ringBasis(kind: 'xy' | 'xz', rx: number, ry: number, rz: number) {
    const u: Vec3 = kind === 'xy' ? [1, 0, 0] : [1, 0, 0];
    const v: Vec3 = kind === 'xy' ? [0, 1, 0] : [0, 0, 1];
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    const rot = (p: Vec3): Vec3 => {
      const [x0, y0, z0] = p;
      const y1 = y0 * cx - z0 * sx;
      const z1 = y0 * sx + z0 * cx;
      const x2 = x0 * cy + z1 * sy;
      const z2 = -x0 * sy + z1 * cy;
      return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
    };
    return { u: rot(u), v: rot(v) };
  }

  function addBlock(o: BlockInput) {
    const base: SceneBlock = {
      x: 0,
      y: 0,
      z: 0,
      sx: 0.6,
      sy: 0.6,
      sz: 0.6,
      tone: 0,
      mark: 0,
      seed: R(0, 100),
      rx: R(-0.3, 0.3),
      ry: R(-0.6, 0.6),
      rz: R(-0.2, 0.2),
      srx: R(-0.07, 0.07),
      sry: R(-0.1, 0.1),
      srz: R(-0.06, 0.06),
      bob: R(0.04, 0.14),
      bobSpeed: R(0.35, 0.8),
      bobPhase: R(0, TAU),
      orbit: null,
      glitch: R(0.55, 1),
      missing: rng() < 0.3 ? Math.floor(rng() * 5) : -1,
    };
    blocks.push({ ...base, ...o, missing: o.missing ?? base.missing });
  }

  function addOrbit(
    center: Vec3,
    radius: number,
    count: number,
    opts: {
      basis?: 'xy' | 'xz';
      tilt?: Vec3;
      minSize?: number;
      maxSize?: number;
      speed?: number;
      tones?: [number, number, number];
      markChance?: number;
      yStretch?: number;
      phaseJitter?: number;
      radialJitter?: number;
    } = {},
  ) {
    const {
      basis = 'xz',
      tilt = [0, 0, 0],
      minSize = 0.28,
      maxSize = 0.72,
      speed = 0.1,
      tones = [0.68, 0.25, 0.07],
      markChance = 0.06,
      yStretch = 1,
      phaseJitter = 0.05,
      radialJitter = 0.07,
    } = opts;
    const b = ringBasis(basis, tilt[0], tilt[1], tilt[2]);
    for (let i = 0; i < count; i++) {
      const size = minSize + (maxSize - minSize) * Math.pow(rng(), 1.7);
      const phase = (i / count) * TAU + R(-phaseJitter, phaseJitter);
      const dir = rng() < 0.12 ? -1 : 1;
      addBlock({
        x: center[0],
        y: center[1],
        z: center[2],
        sx: size * R(0.78, 1.18),
        sy: size * yStretch * R(0.82, 1.28),
        sz: size * R(0.78, 1.15),
        tone: tonePick(tones[0], tones[1]),
        mark: rng() < markChance ? 1 : 0,
        orbit: {
          c: center,
          u: b.u,
          v: b.v,
          radius: radius * R(1 - radialJitter, 1 + radialJitter),
          phase,
          speed: speed * dir * R(0.8, 1.2),
        },
        rx: R(-0.2, 0.2),
        ry: R(-0.4, 0.4),
        rz: R(-0.15, 0.15),
        srx: R(-0.35, 0.35),
        sry: R(-0.5, 0.5),
        srz: R(-0.25, 0.25),
        bob: 0,
        glitch: R(0.55, 1.15),
      });
    }
  }

  function addMonolith(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tone = 0,
    mark = 0,
    opts: BlockInput = {},
  ) {
    addBlock({
      x,
      y,
      z,
      sx: w,
      sy: h,
      sz: d,
      tone,
      mark,
      rx: R(-0.25, 0.25),
      ry: R(-0.6, 0.6),
      rz: R(-0.18, 0.18),
      srx: R(-0.03, 0.03),
      sry: R(-0.05, 0.05),
      srz: R(-0.03, 0.03),
      bob: R(0.08, 0.22),
      bobSpeed: R(0.25, 0.5),
      glitch: R(0.5, 1),
      ...opts,
    });
  }

  function scatter(
    count: number,
    xr: [number, number],
    yr: [number, number],
    zr: [number, number],
    sMin: number,
    sMax: number,
  ) {
    for (let i = 0; i < count; i++) {
      const size = R(sMin, sMax);
      addBlock({
        x: R(xr[0], xr[1]),
        y: R(yr[0], yr[1]),
        z: R(zr[0], zr[1]),
        sx: size * R(0.75, 1.25),
        sy: size * R(0.75, 1.4),
        sz: size * R(0.75, 1.2),
        tone: tonePick(0.76, 0.19),
        mark: rng() < 0.03 ? 1 : 0,
        rx: R(-0.6, 0.6),
        ry: R(-0.8, 0.8),
        rz: R(-0.5, 0.5),
        srx: R(-0.25, 0.25),
        sry: R(-0.3, 0.3),
        srz: R(-0.2, 0.2),
        bob: R(0.15, 0.4),
        bobSpeed: R(0.25, 0.6),
        glitch: R(0.6, 1.1),
      });
    }
  }

  function pushPolyline(
    pts: Vec3[],
    opts: { phase?: number; flow?: number; tint?: number; alpha?: number; closed?: boolean } = {},
  ) {
    const phase = opts.phase ?? R(0, TAU);
    const flow = opts.flow ?? 0.05;
    const tint = opts.tint ?? 0;
    const alpha = opts.alpha ?? 0.45;
    const closed = !!opts.closed;
    const n = pts.length;
    const count = closed ? n : n - 1;
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const ph = phase + i * 0.045;
      lineOut.push(a[0], a[1], a[2], ph, flow, tint, alpha);
      lineOut.push(b[0], b[1], b[2], ph, flow, tint, alpha);
    }
  }

  function addSpiral(
    cx: number,
    y0: number,
    cz: number,
    height: number,
    r0: number,
    r1: number,
    turns: number,
    opts: {
      segs?: number;
      phase?: number;
      wobble?: number;
      flow?: number;
      tint?: number;
      alpha?: number;
    } = {},
  ) {
    const segs = opts.segs ?? 64;
    const phase = opts.phase ?? R(0, TAU);
    const wobble = opts.wobble ?? 0.16;
    const pts: Vec3[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const ang = phase + t * turns * TAU;
      const rad = r0 + (r1 - r0) * t + Math.sin(t * Math.PI * 2 + phase) * wobble;
      pts.push([cx + Math.cos(ang) * rad, y0 + (height - 0) * t, cz + Math.sin(ang) * rad * 0.82]);
    }
    pushPolyline(pts, opts);
  }

  function addLineRing(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    basis: 'xy' | 'xz',
    tilt: Vec3,
    opts = {},
  ) {
    const b = ringBasis(basis, tilt[0], tilt[1], tilt[2]);
    const segs = 80;
    const pts: Vec3[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * TAU;
      const ca = Math.cos(a) * radius;
      const sa = Math.sin(a) * radius;
      pts.push([
        cx + b.u[0] * ca + b.v[0] * sa,
        cy + b.u[1] * ca + b.v[1] * sa,
        cz + b.u[2] * ca + b.v[2] * sa,
      ]);
    }
    pushPolyline(pts, { closed: true, ...opts });
  }

  function addDust(
    count: number,
    xr: [number, number],
    yr: [number, number],
    zr: [number, number],
    tintBias = 0,
  ) {
    for (let i = 0; i < count; i++) {
      const tr = rng();
      const tint = tr < 0.56 + tintBias ? 0 : tr < 0.84 ? 1 : tr < 0.95 ? 2 : 3;
      dustOut.push(
        R(xr[0], xr[1]),
        R(yr[0], yr[1]),
        R(zr[0], zr[1]),
        R(0.07, 0.19),
        R(0.3, 0.82),
        tint,
        R(0, 1),
      );
    }
  }

  function addGlow(x: number, y: number, z: number, size: number, alpha: number, tint: number) {
    glowOut.push(x, y, z, size, alpha, tint);
  }

  const ANCHOR: Vec3 = [0.95, 20.05, 0.1];
  const CORE_B: Vec3 = [4.35, 15.6, -1.75];

  addBlock({
    x: ANCHOR[0],
    y: ANCHOR[1],
    z: ANCHOR[2],
    sx: 1.42,
    sy: 1.42,
    sz: 1.42,
    tone: 0,
    mark: 1,
    missing: 2,
    seed: 42.7,
    rx: 0.08,
    ry: 0.46,
    rz: 0.04,
    srx: 0.02,
    sry: 0.08,
    srz: 0.02,
    bob: 0.14,
    bobSpeed: 0.4,
    glitch: 1.15,
  });

  addOrbit(ANCHOR, 1.9, 5, {
    basis: 'xy',
    tilt: [0.35, 0.15, 0.25],
    minSize: 0.24,
    maxSize: 0.44,
    speed: 0.32,
    tones: [0.25, 0.42, 0.33],
    markChance: 0,
  });
  addOrbit(ANCHOR, 2.75, low ? 8 : 11, {
    basis: 'xy',
    tilt: [0.42, 0.2, 0.12],
    minSize: 0.3,
    maxSize: 0.8,
    speed: 0.13,
    tones: [0.68, 0.25, 0.07],
    markChance: 0.09,
  });
  addOrbit(ANCHOR, 4.0, low ? 10 : 14, {
    basis: 'xz',
    tilt: [-0.48, 0.3, -0.3],
    minSize: 0.2,
    maxSize: 0.52,
    speed: -0.075,
    tones: [0.76, 0.19, 0.05],
    markChance: 0.04,
  });

  // Eight-step floating block staircase
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const bx = 1.3 + i * 0.64 + R(-0.08, 0.08);
    const by = 19.15 - i * 0.45 + R(-0.08, 0.08);
    const bz = 0.75 - i * 1.5;
    const sz = 0.86 + (0.46 - 0.86) * t;
    addMonolith(bx, by, bz, sz, sz * R(0.82, 1.18), sz, i % 3 === 1 ? 1 : 0, i === 3 ? 1 : 0);
    addBlock({
      x: bx + 0.48 + R(-0.06, 0.06),
      y: by - 0.22 + R(-0.08, 0.08),
      z: bz + 0.25,
      sx: sz * 0.5,
      sy: sz * 0.58,
      sz: sz * 0.5,
      tone: rng() < 0.28 ? 1 : 0,
      rx: R(-0.4, 0.4),
      ry: R(-0.6, 0.6),
      rz: R(-0.3, 0.3),
      bob: R(0.1, 0.24),
      bobSpeed: R(0.3, 0.6),
      glitch: R(0.7, 1.1),
    });
  }

  addBlock({
    x: CORE_B[0],
    y: CORE_B[1],
    z: CORE_B[2],
    sx: 1.12,
    sy: 1.12,
    sz: 1.12,
    tone: 0,
    mark: 1,
    missing: 4,
    seed: 11.3,
    rx: -0.06,
    ry: 0.35,
    rz: 0.05,
    srx: 0.02,
    sry: 0.07,
    srz: 0.02,
    bob: 0.12,
    bobSpeed: 0.42,
    glitch: 1.05,
  });
  addOrbit(CORE_B, 2.5, low ? 7 : 10, {
    basis: 'xy',
    tilt: [0.25, 0.1, 0.25],
    minSize: 0.24,
    maxSize: 0.62,
    speed: -0.11,
    tones: [0.66, 0.27, 0.07],
    markChance: 0.07,
  });
  addOrbit(CORE_B, 3.6, low ? 9 : 12, {
    basis: 'xz',
    tilt: [-0.6, 0.15, 0.32],
    minSize: 0.18,
    maxSize: 0.42,
    speed: 0.07,
    tones: [0.78, 0.18, 0.04],
  });

  addMonolith(5.6, 21.2, -3.4, 0.45, 1.5, 0.45, 1);
  addMonolith(6.2, 17.3, 0.5, 0.5, 1.2, 0.5, 0);
  addMonolith(2.7, 22.4, -2.0, 0.36, 1.05, 0.36, 0);
  addMonolith(-0.1, 22.8, -3.6, 0.4, 1.45, 0.4, 0);
  addMonolith(3.1, 14.0, -3.0, 0.55, 1.0, 0.55, 0);
  addMonolith(6.7, 19.6, -5.2, 0.42, 1.7, 0.42, 0);

  scatter(low ? 10 : 18, [0.5, 7.4], [13.5, 23.5], [-8, 2.5], 0.1, 0.28);

  const farCount = low ? 8 : 14;
  for (let i = 0; i < farCount; i++) {
    addBlock({
      x: R(2.5, 13),
      y: R(10, 26),
      z: R(-16, -30),
      sx: R(0.8, 2.2),
      sy: R(0.9, 3.0),
      sz: R(0.7, 1.6),
      tone: rng() < 0.86 ? 0 : 1,
      mark: rng() < 0.12 ? 1 : 0,
      rx: R(-0.2, 0.2),
      ry: R(-0.6, 0.6),
      rz: R(-0.2, 0.2),
      srx: R(-0.02, 0.02),
      sry: R(-0.03, 0.03),
      srz: R(-0.02, 0.02),
      bob: R(0.08, 0.25),
      bobSpeed: R(0.15, 0.35),
      glitch: R(0.5, 0.9),
    });
  }

  for (let i = 0; i < 5; i++) {
    addSpiral(ANCHOR[0], 11.5, ANCHOR[2], R(20, 23), R(1.4, 1.8), R(2.3, 4.0), R(1.0, 1.8), {
      phase: R(0, TAU),
      flow: R(0.06, 0.11),
      tint: i === 4 ? 1 : 0,
      alpha: R(0.42, 0.7),
      wobble: 0.16,
    });
  }
  addSpiral(CORE_B[0] + 1.2, 10.5, CORE_B[2] - 1.2, 19, 1.6, 3.0, 1.4, {
    flow: 0.08,
    tint: 3,
    alpha: 0.34,
    wobble: 0.18,
  });
  addLineRing(ANCHOR[0], ANCHOR[1], ANCHOR[2], 2.75, 'xy', [0.42, 0.2, 0.12], { flow: 0.02, alpha: 0.42 });
  addLineRing(ANCHOR[0], ANCHOR[1], ANCHOR[2], 4.0, 'xz', [-0.48, 0.3, -0.3], {
    flow: 0.02,
    tint: 1,
    alpha: 0.32,
  });
  addLineRing(ANCHOR[0], ANCHOR[1], ANCHOR[2], 5.15, 'xy', [0.95, 0, 0.55], {
    flow: 0.025,
    tint: 2,
    alpha: 0.22,
  });
  addLineRing(CORE_B[0], CORE_B[1], CORE_B[2], 2.5, 'xy', [0.25, 0.1, 0.25], { flow: 0.02, alpha: 0.4 });
  addLineRing(CORE_B[0], CORE_B[1], CORE_B[2], 3.6, 'xz', [-0.6, 0.15, 0.32], {
    flow: 0.02,
    tint: 1,
    alpha: 0.3,
  });

  addDust(low ? 65 : 110, [0.4, 7], [12, 24], [-6, 2.6]);
  addDust(low ? 55 : 90, [1, 9], [12, 26], [-10, 3], 0.06);
  addDust(low ? 30 : 50, [0.6, 6.5], [14, 22], [-4, 1.5], -0.06);

  addGlow(ANCHOR[0], ANCHOR[1], ANCHOR[2], 2.4, 0.16, 0);
  addGlow(ANCHOR[0], ANCHOR[1], ANCHOR[2], 4.2, 0.055, 1);
  addGlow(ANCHOR[0], ANCHOR[1], ANCHOR[2], 1.35, 0.1, 2);
  addGlow(CORE_B[0], CORE_B[1], CORE_B[2], 2.0, 0.13, 0);
  addGlow(CORE_B[0], CORE_B[1], CORE_B[2], 3.4, 0.055, 3);
  addGlow(4.9, 18.9, -4.5, 3.2, 0.05, 1);

  return {
    blocks,
    lines: new Float32Array(lineOut),
    dust: new Float32Array(dustOut),
    glows: new Float32Array(glowOut),
  };
}

export type BookGeometry = {
  data: Float32Array<ArrayBuffer>;
  indices: Uint16Array<ArrayBuffer>;
  count: number;
};

export function buildBookGeometry(): BookGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const hw = 0.5;
  const hh = 0.19;
  const hd = 0.37;
  let vBase = 0;

  function quad(a: number[], b: number[], c: number[], d: number[], n: number[]) {
    positions.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k++) normals.push(n[0], n[1], n[2]);
    indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
    vBase += 4;
  }

  quad([-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd], [0, 1, 0]);
  quad([-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd], [0, -1, 0]);
  quad([-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd], [0, 0, 1]);
  quad([hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd], [0, 0, -1]);
  quad([hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd], [1, 0, 0]);
  quad([-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd], [-1, 0, 0]);

  const count = vBase;
  const data = new Float32Array(count * 6);
  let o = 0;
  for (let i = 0; i < count; i++) {
    data[o++] = positions[i * 3];
    data[o++] = positions[i * 3 + 1];
    data[o++] = positions[i * 3 + 2];
    data[o++] = normals[i * 3];
    data[o++] = normals[i * 3 + 1];
    data[o++] = normals[i * 3 + 2];
  }

  return { data, indices: new Uint16Array(indices), count: indices.length };
}
