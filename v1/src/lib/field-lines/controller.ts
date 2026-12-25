import type { Rgb, SurfaceKey, SurfacePalette, SurfacePalettes } from '../theme/color';

export type FieldLinesOptions = {
  canvas: HTMLCanvasElement;
  heroEl: HTMLElement;
  getSurfaces: () => SurfacePalettes;
  reducedMotion: boolean;
};

export type FieldLinesController = {
  destroy: () => void;
};

const TAU = Math.PI * 2;

const RING_SPECS: Record<string, Array<[number, number, number, number]>> = {
  about: [
    [0.34, 0.84, -0.28, 3],
    [0.76, 0.14, 0.3, 2],
  ],
  work: [
    [0.16, 0.13, 0.28, 3],
    [0.5, 0.86, -0.2, 2],
    [0.84, 0.17, 0.24, 3],
  ],
  achievements: [[0.48, 0.86, -0.3, 2]],
  experience: [
    [0.12, 0.15, 0.26, 3],
    [0.5, 0.88, -0.22, 2],
    [0.85, 0.16, 0.2, 3],
  ],
  skills: [[0.46, 0.88, -0.16, 3]],
  education: [[0.48, 0.12, 0.3, 2]],
  contact: [
    [0.3, 0.84, -0.26, 3],
    [0.78, 0.14, 0.22, 2],
  ],
};

const DEFAULT_SPECS: Array<[number, number, number, number]> = [
  [0.35, 0.84, -0.25, 2],
  [0.75, 0.15, 0.28, 2],
];

type Band = {
  id: string;
  top: number;
  bottom: number;
  height: number;
  surface: SurfaceKey;
  pal: SurfacePalette;
};

type Ring = {
  cx: number;
  cy: number;
  radii: number[];
  maxR: number;
  ratio: number;
  tilt: number;
  speed: number;
  seed: number;
};

type SpineNode = { x: number; y: number; ring: boolean };

type Cord = {
  nodes: SpineNode[];
  y0: number;
  y1: number;
  k: number;
  amp: number;
  braid: number;
  spread: number;
  phase: number;
  speed: number;
  seed: number;
  markerOffset: number;
};

type Speck = {
  x: number;
  docY: number;
  size: number;
  seed: number;
  role: number;
  speed: number;
};

type Pulse = { x: number; docY: number; t0: number };

function makeRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampNum(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function sstepNum(t: number) {
  return t * t * (3 - 2 * t);
}

function rgba(c: Rgb, a: number) {
  return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
}

export function createFieldLinesController(options: FieldLinesOptions): FieldLinesController | null {
  const { canvas, heroEl, getSurfaces, reducedMotion } = options;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cleanups: Array<() => void> = [];
  let destroyed = false;
  let surfaces = getSurfaces();

  let viewW = 1;
  let viewH = 1;
  let dpr = 1;
  let heroBottom = 0;
  let bands: Band[] = [];
  let rings: Ring[] = [];
  let cords: Cord[] = [];
  let specks: Speck[] = [];
  const pulses: Pulse[] = [];

  const ptr = { tx: 0, ty: 0, on: 0 };
  let ptrX = 0;
  let ptrY = 0;
  let scrollEnergy = 0;
  let prevScroll = window.scrollY || 0;
  const t0 = performance.now();

  function resizeCanvas() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.floor(w * nextDpr) || canvas.height !== Math.floor(h * nextDpr)) {
      canvas.width = Math.floor(w * nextDpr);
      canvas.height = Math.floor(h * nextDpr);
    }
    viewW = w;
    viewH = h;
    dpr = nextDpr;
  }

  function paletteAt(y: number): SurfacePalette {
    if (!bands.length) return surfaces.light;
    if (y < bands[0].top) return surfaces.bridge;
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      if (y >= b.top && y < b.bottom) return b.pal;
    }
    return bands[bands.length - 1].pal;
  }

  function measure() {
    resizeCanvas();
    const sy = window.scrollY || 0;
    bands = [];
    document.querySelectorAll<HTMLElement>('[data-field-section]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.height < 10) return;
      const top = r.top + sy;
      const surface = (el.dataset.surface as SurfaceKey | undefined) ?? 'light';
      bands.push({
        id: el.id || el.dataset.fieldSection || 'section',
        top,
        bottom: top + r.height,
        height: r.height,
        surface,
        pal: surfaces[surface] ?? surfaces.light,
      });
    });
    bands.sort((a, b) => a.top - b.top);
    const heroRect = heroEl.getBoundingClientRect();
    heroBottom = heroRect.top + sy + heroEl.offsetHeight;

    const scale = clampNum(viewW / 1440, 0.48, 1.12);
    rings = [];
    let ringIndex = 0;
    for (const band of bands) {
      const specs = RING_SPECS[band.id] ?? DEFAULT_SPECS;
      for (const spec of specs) {
        const baseR = spec[3] === 3 ? [190, 320, 470] : [200, 350];
        rings.push({
          cx: viewW * spec[1],
          cy: band.top + band.height * spec[0],
          radii: baseR.map((r) => r * scale * (0.93 + ((ringIndex * 7 + 3) % 5) * 0.035)),
          maxR: baseR[baseR.length - 1] * scale * 1.12,
          ratio: 0.64,
          tilt: spec[2],
          speed: 0.045 + (ringIndex % 4) * 0.012,
          seed: 1.3 + ringIndex * 1.71,
        });
        ringIndex++;
      }
    }

    const pageBottom = bands.length ? bands[bands.length - 1].bottom : document.documentElement.scrollHeight;
    const y0 = heroBottom + 24;
    const y1 = pageBottom - 46;
    const anchors = rings
      .slice()
      .sort((a, b) => a.cy - b.cy)
      .filter((r) => r.cy > y0 + 90 && r.cy < y1 - 90);
    const spineLeft: SpineNode[] = [];
    const spineRight: SpineNode[] = [];
    anchors.forEach((r) => {
      (r.cx >= viewW * 0.5 ? spineRight : spineLeft).push({ x: r.cx, y: r.cy, ring: true });
    });
    const makeNodes = (list: SpineNode[]): SpineNode[] => [
      { x: viewW * 0.5, y: y0, ring: false },
      ...list,
      { x: viewW * 0.47, y: y1, ring: false },
    ];
    const waveK = TAU / Math.max(760, viewH * 0.95);
    cords = [
      {
        nodes: makeNodes(spineRight),
        y0,
        y1,
        k: waveK,
        amp: clampNum(viewW * 0.016, 10, 26),
        braid: clampNum(viewW * 0.008, 5, 12),
        spread: clampNum(viewW * 0.01, 7, 14),
        phase: 0.5,
        speed: 0.5,
        seed: 0.31,
        markerOffset: 0,
      },
      {
        nodes: makeNodes(spineLeft),
        y0,
        y1,
        k: waveK * 1.08,
        amp: clampNum(viewW * 0.015, 10, 24),
        braid: clampNum(viewW * 0.008, 5, 12),
        spread: clampNum(viewW * 0.01, 7, 14),
        phase: 2.4,
        speed: 0.44,
        seed: 0.71,
        markerOffset: 240,
      },
    ];

    const rng = makeRng(0xfc01d);
    specks = [];
    for (let i = 0; i < 110; i++) {
      specks.push({
        x: rng() * viewW,
        docY: heroBottom + rng() * Math.max(200, pageBottom - heroBottom),
        size: 1.3 + rng() * 2.1,
        seed: rng() * 10,
        role: i % 3,
        speed: 0.5 + rng() * 1.4,
      });
    }
  }

  function spineXAt(c: Cord, docY: number) {
    const nodes = c.nodes;
    const n = nodes.length;
    if (n === 1 || docY <= nodes[0].y) return nodes[0].x;
    if (docY >= nodes[n - 1].y) return nodes[n - 1].x;
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (nodes[mid].y <= docY) lo = mid;
      else hi = mid;
    }
    const p1 = nodes[lo];
    const p2 = nodes[hi];
    const p0 = nodes[Math.max(0, lo - 1)];
    const p3 = nodes[Math.min(n - 1, hi + 1)];
    const dy = p2.y - p1.y;
    const t = (docY - p1.y) / dy;
    const rawM1 = lo > 0 ? (p2.x - p0.x) / (p2.y - p0.y) : (p2.x - p1.x) / dy;
    const rawM2 = hi < n - 1 ? (p3.x - p1.x) / (p3.y - p1.y) : (p2.x - p1.x) / dy;
    const m1 = clampNum(rawM1, -1.8, 1.8);
    const m2 = clampNum(rawM2, -1.8, 1.8);
    const t2 = t * t;
    const t3 = t2 * t;
    const x =
      (2 * t3 - 3 * t2 + 1) * p1.x +
      (t3 - 2 * t2 + t) * dy * m1 +
      (-2 * t3 + 3 * t2) * p2.x +
      (t3 - t2) * dy * m2;
    return clampNum(x, -40, viewW + 40);
  }

  function nodeConvergence(c: Cord, docY: number) {
    const nodes = c.nodes;
    const n = nodes.length;
    if (docY <= nodes[0].y || docY >= nodes[n - 1].y) return 0;
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (nodes[mid].y <= docY) lo = mid;
      else hi = mid;
    }
    const d = Math.min(docY - nodes[lo].y, nodes[hi].y - docY);
    return sstepNum(clampNum(d / 130, 0, 1));
  }

  function cordPointAt(
    c: Cord,
    docY: number,
    strand: number,
    t: number,
    scroll: number,
    staticMode: boolean,
  ) {
    const base = spineXAt(c, docY);
    const conv = nodeConvergence(c, docY);
    const px = staticMode ? 0 : ptrX;
    const py = staticMode ? 0 : ptrY;
    const amp = c.amp * (1 + (staticMode ? 0 : scrollEnergy) * 0.3);
    const wig =
      Math.sin(docY * c.k + c.phase + t * c.speed) *
      amp *
      (0.62 + 0.38 * Math.sin(docY * c.k * 0.41 + c.phase * 1.7));
    const braid = Math.sin(docY * c.k * 2.2 + c.phase * 1.9 + strand * 2.094 + t * c.speed * 1.7) * c.braid;
    const spread = (strand - 1) * c.spread;
    const x = base + px * 18 + conv * (wig + spread + braid);
    return { x, y: docY - scroll + py * 10, docY };
  }

  function cordGradient(c: Cord, role: keyof SurfacePalette, alpha: number, scroll: number) {
    const ya = c.y0 - scroll;
    const yb = c.y1 - scroll;
    const grad = ctx!.createLinearGradient(0, ya, 0, yb);
    const len = Math.max(1, c.y1 - c.y0);
    const stops: Array<{ u: number; pal: SurfacePalette }> = [{ u: 0, pal: paletteAt(c.y0) }];
    for (let bi = 1; bi < bands.length; bi++) {
      const bnd = bands[bi].top;
      if (bnd <= c.y0 + 4 || bnd >= c.y1 - 4) continue;
      const trans = 140;
      stops.push({ u: clampNum((bnd - trans - c.y0) / len, 0, 1), pal: paletteAt(bnd - trans - 2) });
      stops.push({ u: clampNum((bnd + trans - c.y0) / len, 0, 1), pal: paletteAt(bnd + trans + 2) });
    }
    stops.push({ u: 1, pal: paletteAt(c.y1) });
    stops.sort((a, b) => a.u - b.u);
    for (const stop of stops) grad.addColorStop(stop.u, rgba(stop.pal[role], alpha));
    return grad;
  }

  function drawRing(r: Ring, t: number, scroll: number, staticMode: boolean) {
    const pal = paletteAt(r.cy);
    const aMul = viewW < 720 ? 0.58 : 1;
    const cx = r.cx + (staticMode ? 0 : ptrX * 18) + Math.sin(t * 0.22 + r.seed) * 4;
    const cy = r.cy - scroll + (staticMode ? 0 : ptrY * 10) + Math.cos(t * 0.18 + r.seed) * 3;
    const roles: Rgb[] = [pal.base, pal.a, pal.b];

    ctx!.save();
    ctx!.translate(cx, cy);
    ctx!.rotate(r.tilt + Math.sin(t * 0.12 + r.seed) * 0.05);

    for (let k = 0; k < r.radii.length; k++) {
      const rx = r.radii[k] * (1 + 0.018 * Math.sin(t * 0.5 + k * 1.7 + r.seed));
      const ry = rx * r.ratio;
      ctx!.beginPath();
      ctx!.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx!.strokeStyle = rgba(roles[k % 3], (0.23 - k * 0.032) * aMul);
      ctx!.lineWidth = k === 0 ? 1.3 : 0.95;
      ctx!.stroke();

      const markers = 2 + k;
      for (let m = 0; m < markers; m++) {
        const dir = (k % 2 === 0 ? 1 : -1) * r.speed * (1.2 + k * 0.35);
        const ang = (m / markers) * TAU + t * dir + r.seed * 1.9 + k * 0.7;
        const mx = Math.cos(ang) * rx;
        const my = Math.sin(ang) * ry;
        const ms = k === 0 ? 4.2 : 5.5 + (m % 2) * 2.4;
        const mcol = (m + k) % 2 === 0 ? pal.a : pal.b;
        ctx!.save();
        ctx!.translate(mx, my);
        ctx!.rotate(ang + t * 0.35);
        if ((m + k) % 3 === 0) {
          ctx!.strokeStyle = rgba(mcol, 0.48 * aMul);
          ctx!.lineWidth = 1.15;
          ctx!.strokeRect(-ms / 2, -ms / 2, ms, ms);
        } else {
          ctx!.fillStyle = rgba(mcol, 0.5 * aMul);
          ctx!.fillRect(-ms / 2, -ms / 2, ms, ms);
        }
        ctx!.restore();
      }
    }

    ctx!.strokeStyle = rgba(pal.a, 0.36 * aMul);
    ctx!.lineWidth = 1.2;
    ctx!.beginPath();
    ctx!.moveTo(-15, 0);
    ctx!.lineTo(15, 0);
    ctx!.moveTo(0, -15);
    ctx!.lineTo(0, 15);
    ctx!.stroke();
    ctx!.beginPath();
    ctx!.arc(0, 0, 7, 0, TAU);
    ctx!.strokeStyle = rgba(pal.b, 0.32 * aMul);
    ctx!.lineWidth = 1;
    ctx!.stroke();
    ctx!.restore();
  }

  function drawCord(c: Cord, t: number, scroll: number, staticMode: boolean) {
    const roles: Array<keyof SurfacePalette> = ['base', 'a', 'b'];
    const aMul = viewW < 720 ? 0.6 : 1;
    const step = 22;
    const startY = Math.max(c.y0, c.y0 + Math.floor((scroll - 160 - c.y0) / step) * step);
    const endY = Math.min(c.y1, c.y0 + Math.ceil((scroll + viewH + 160 - c.y0) / step) * step);

    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const alpha = (sIdx === 0 ? 0.29 : sIdx === 1 ? 0.23 : 0.19) * aMul;
      ctx!.beginPath();
      let first = true;
      for (let y = startY; y <= endY + 0.01; y += step) {
        const yy = Math.min(y, endY);
        const pt = cordPointAt(c, yy, sIdx, t, scroll, staticMode);
        if (first) {
          ctx!.moveTo(pt.x, pt.y);
          first = false;
        } else {
          ctx!.lineTo(pt.x, pt.y);
        }
        if (yy >= endY) break;
      }
      ctx!.strokeStyle = cordGradient(c, roles[sIdx], alpha, scroll);
      ctx!.lineWidth = sIdx === 0 ? 1.5 : 0.95;
      ctx!.lineCap = 'round';
      ctx!.lineJoin = 'round';
      ctx!.stroke();
    }

    for (const nd of c.nodes) {
      if (!nd.ring) continue;
      const y = nd.y - scroll + (staticMode ? 0 : ptrY * 10);
      if (y < -30 || y > viewH + 30) continue;
      const x = spineXAt(c, nd.y) + (staticMode ? 0 : ptrX * 18);
      const pal = paletteAt(nd.y);
      ctx!.beginPath();
      ctx!.arc(x, y, 22, 0, TAU);
      ctx!.fillStyle = rgba(pal.a, 0.07 * aMul + 0.025);
      ctx!.fill();
      ctx!.save();
      ctx!.translate(x, y);
      ctx!.rotate(Math.PI / 4);
      ctx!.fillStyle = rgba(pal.a, 0.64 * aMul);
      ctx!.fillRect(-5, -5, 10, 10);
      ctx!.strokeStyle = rgba(pal.b, 0.42 * aMul);
      ctx!.lineWidth = 1;
      ctx!.strokeRect(-8, -8, 16, 16);
      ctx!.restore();
    }

    const spacing = 480;
    const travel = staticMode ? 0 : t * 24 + c.markerOffset;
    const firstK = Math.floor((scroll - 140 - c.y0 - travel) / spacing) - 1;
    const lastK = Math.ceil((scroll + viewH + 140 - c.y0 - travel) / spacing) + 1;
    for (let kk = firstK; kk <= lastK; kk++) {
      const docY = c.y0 + travel + kk * spacing;
      if (docY < c.y0 + 40 || docY > c.y1 - 40) continue;
      const pt = cordPointAt(c, docY, 1, t, scroll, staticMode);
      if (pt.y < -50 || pt.y > viewH + 50) continue;
      const pal = paletteAt(docY);
      const col = ((kk + (c.seed > 0.5 ? 1 : 0)) % 2 === 0 ? pal.a : pal.b) ?? pal.a;
      const sizeS = 5.5 + (((kk % 3) + 3) % 3) * 1.5;
      ctx!.beginPath();
      ctx!.arc(pt.x, pt.y, sizeS * 1.9, 0, TAU);
      ctx!.fillStyle = rgba(col, 0.075);
      ctx!.fill();
      ctx!.save();
      ctx!.translate(pt.x, pt.y);
      ctx!.rotate(Math.PI / 4);
      ctx!.fillStyle = rgba(col, 0.58 * aMul);
      ctx!.fillRect(-sizeS / 2, -sizeS / 2, sizeS, sizeS);
      ctx!.restore();
    }
  }

  function drawSpecks(t: number, scroll: number, staticMode: boolean) {
    const aMul = viewW < 720 ? 0.62 : 1;
    for (const sp of specks) {
      const y = sp.docY - scroll;
      if (y < -10 || y > viewH + 10) continue;
      const pal = paletteAt(sp.docY);
      const col = sp.role === 0 ? pal.a : sp.role === 1 ? pal.b : pal.c;
      const tw = staticMode ? 0.6 : 0.5 + 0.5 * Math.sin(t * sp.speed + sp.seed * 6);
      const x = sp.x + (staticMode ? 0 : Math.sin(t * 0.18 + sp.seed) * 7 + ptrX * 10);
      ctx!.beginPath();
      ctx!.arc(x, y, sp.size, 0, TAU);
      ctx!.fillStyle = rgba(col, (0.1 + 0.22 * tw) * aMul);
      ctx!.fill();
    }
  }

  function drawPulses(t: number, scroll: number) {
    for (let i = pulses.length - 1; i >= 0; i--) {
      const pl = pulses[i];
      const age = t - pl.t0;
      if (age < 0 || age > 1.1) {
        pulses.splice(i, 1);
        continue;
      }
      const pal = paletteAt(pl.docY);
      const k = age / 1.1;
      const rad = age * 460;
      const fade = Math.pow(1 - k, 1.6) * 0.26;
      ctx!.save();
      ctx!.translate(pl.x, pl.docY - scroll + ptrY * 12);
      ctx!.scale(1, 0.82);
      ctx!.beginPath();
      ctx!.arc(0, 0, rad, 0, TAU);
      ctx!.strokeStyle = rgba(pal.a, fade);
      ctx!.lineWidth = 1.4;
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.arc(0, 0, rad * 0.68, 0, TAU);
      ctx!.strokeStyle = rgba(pal.b, fade * 0.8);
      ctx!.lineWidth = 1;
      ctx!.stroke();
      ctx!.restore();
    }
  }

  function draw(now: number, staticMode: boolean) {
    if (destroyed) return;
    const t = staticMode ? 0 : Math.max(0, (now - t0) / 1000);
    const scroll = window.scrollY || 0;

    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, viewW, viewH);

    const clipTop = Math.max(0, heroBottom - scroll);
    if (clipTop >= viewH) return;

    ctx!.save();
    ctx!.beginPath();
    ctx!.rect(0, clipTop, viewW, viewH - clipTop);
    ctx!.clip();

    const cullTop = scroll - 320;
    const cullBot = scroll + viewH + 320;

    for (const r of rings) {
      if (r.cy + r.maxR < cullTop || r.cy - r.maxR > cullBot) continue;
      drawRing(r, t, scroll, staticMode);
    }
    for (const c of cords) {
      if (c.y1 < cullTop || c.y0 > cullBot) continue;
      drawCord(c, t, scroll, staticMode);
    }
    drawSpecks(t, scroll, staticMode);
    if (!staticMode) drawPulses(t, scroll);

    ctx!.restore();
  }

  let raf = 0;
  let lastNow = 0;

  function loop(now: number) {
    raf = 0;
    if (destroyed) return;
    const dt = lastNow ? Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;
    const scroll = window.scrollY || 0;
    const sv = (scroll - prevScroll) / Math.max(0.001, dt);
    prevScroll = scroll;
    const targetE = clampNum(Math.abs(sv) / (viewH * 1.8), 0, 1);
    scrollEnergy += (targetE - scrollEnergy) * (targetE > scrollEnergy ? 0.22 : 0.055);

    const k = 1 - Math.exp(-dt * 7);
    ptrX += (ptr.tx * ptr.on - ptrX) * k;
    ptrY += (ptr.ty * ptr.on - ptrY) * k;

    draw(now, false);
    raf = window.requestAnimationFrame(loop);
  }

  let resizeRaf = 0;
  function scheduleResize() {
    if (resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = 0;
      measure();
      if (reducedMotion) draw(performance.now(), true);
    });
  }

  measure();

  const resizeObserver = new ResizeObserver(scheduleResize);
  document.querySelectorAll<HTMLElement>('[data-field-section]').forEach((el) => resizeObserver.observe(el));
  window.addEventListener('resize', scheduleResize, { passive: true });
  cleanups.push(() => {
    resizeObserver.disconnect();
    window.removeEventListener('resize', scheduleResize);
  });

  const onThemeChange = () => {
    surfaces = getSurfaces();
    measure();
    if (reducedMotion) draw(performance.now(), true);
  };
  window.addEventListener('themechange', onThemeChange);
  cleanups.push(() => window.removeEventListener('themechange', onThemeChange));

  const onScroll = () => {
    if (reducedMotion) draw(performance.now(), true);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', onScroll));

  if (reducedMotion) {
    draw(performance.now(), true);
    return {
      destroy() {
        destroyed = true;
        cleanups.forEach((fn) => fn());
      },
    };
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    ptr.tx = (event.clientX / viewW) * 2 - 1;
    ptr.ty = (event.clientY / viewH) * 2 - 1;
    ptr.on = 1;
  };
  const onLeaveDoc = () => {
    ptr.on = 0;
  };
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const scroll = window.scrollY || 0;
    if (scroll + event.clientY < heroBottom) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button, [data-project-id], [data-open-project], dialog, .hud-bar, .preview-card'))
      return;
    pulses.push({
      x: event.clientX,
      docY: scroll + event.clientY,
      t0: Math.max(0, (performance.now() - t0) / 1000),
    });
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeaveDoc);
  window.addEventListener('pointerdown', onDown, { passive: true });
  cleanups.push(() => {
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('mouseleave', onLeaveDoc);
    window.removeEventListener('pointerdown', onDown);
  });

  raf = window.requestAnimationFrame(loop);

  return {
    destroy() {
      destroyed = true;
      if (raf) window.cancelAnimationFrame(raf);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      cleanups.forEach((fn) => fn());
    },
  };
}
