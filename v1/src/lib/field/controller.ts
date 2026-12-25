import type { FieldPalette } from '../theme/color';
import {
  add3,
  clamp,
  cross3,
  lookAt,
  mix3,
  mul4,
  norm3,
  perspective,
  scale3,
  sstep,
  sub3,
  type Vec3,
} from './math';
import { buildBookGeometry, buildScene, type SceneData } from './scene';
import { buildSurfaceTexture, SURFACE_TEXTURE_SIZE } from './texture';
import {
  BG_FS,
  BG_VS,
  BLOCK_FS,
  BLOCK_VS,
  DUST_FS,
  DUST_VS,
  GLOW_FS,
  GLOW_VS,
  LINE_FS,
  LINE_VS,
} from './shaders';

export type FieldControllerOptions = {
  canvas: HTMLCanvasElement;
  heroEl: HTMLElement;
  getPalette: () => FieldPalette;
  reducedMotion: boolean;
  onReady?: () => void;
  onContextLost?: () => void;
};

export type FieldController = {
  destroy: () => void;
};

const FOV = (44 * Math.PI) / 180;
const TAN_HALF = Math.tan(FOV / 2);

const CAM_A = { cam: [0.7, 18.7, 12.6] as Vec3, target: [-1.35, 17.35, 0.0] as Vec3 };
const CAM_B = { cam: [1.55, 16.85, 9.7] as Vec3, target: [-0.4, 15.95, -1.0] as Vec3 };

export function createFieldController(options: FieldControllerOptions): FieldController | null {
  const { canvas, heroEl, getPalette, reducedMotion, onReady, onContextLost } = options;

  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
    });
  } catch {
    gl = null;
  }
  if (!gl) return null;
  const ctx = gl;

  let destroyed = false;
  const cleanups: Array<() => void> = [];
  const listen = <K extends keyof WindowEventMap>(
    target: Window,
    type: K,
    handler: (event: WindowEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ) => {
    target.addEventListener(type, handler, opts);
    cleanups.push(() => target.removeEventListener(type, handler, opts));
  };
  const listenEl = <K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ) => {
    target.addEventListener(type, handler, opts);
    cleanups.push(() => target.removeEventListener(type, handler, opts));
  };

  /* ---------- shader helpers ---------- */

  function compileShader(type: number, src: string) {
    const shader = ctx.createShader(type);
    if (!shader) return null;
    ctx.shaderSource(shader, src);
    ctx.compileShader(shader);
    if (!ctx.getShaderParameter(shader, ctx.COMPILE_STATUS)) {
      console.error('CTA field shader error:\n' + ctx.getShaderInfoLog(shader));
      ctx.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(vsSrc: string, fsSrc: string) {
    const vs = compileShader(ctx.VERTEX_SHADER, vsSrc);
    const fs = compileShader(ctx.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) {
      if (vs) ctx.deleteShader(vs);
      if (fs) ctx.deleteShader(fs);
      return null;
    }
    const program = ctx.createProgram();
    if (!program) return null;
    ctx.attachShader(program, vs);
    ctx.attachShader(program, fs);
    ctx.linkProgram(program);
    if (!ctx.getProgramParameter(program, ctx.LINK_STATUS)) {
      console.error('CTA field link error:\n' + ctx.getProgramInfoLog(program));
      ctx.deleteProgram(program);
      return null;
    }
    ctx.deleteShader(vs);
    ctx.deleteShader(fs);
    return program;
  }

  function collectUniforms(program: WebGLProgram, names: string[]) {
    const out: Record<string, WebGLUniformLocation | null> = {};
    for (const name of names) out[name] = ctx.getUniformLocation(program, name);
    return out;
  }

  const bgProg = createProgram(BG_VS, BG_FS);
  const blockProg = createProgram(BLOCK_VS, BLOCK_FS);
  const lineProg = createProgram(LINE_VS, LINE_FS);
  const dustProg = createProgram(DUST_VS, DUST_FS);
  const glowProg = createProgram(GLOW_VS, GLOW_FS);
  if (!bgProg || !blockProg || !lineProg || !dustProg || !glowProg) {
    [bgProg, blockProg, lineProg, dustProg, glowProg].forEach((p) => p && ctx.deleteProgram(p));
    return null;
  }
  cleanups.push(() => {
    [bgProg, blockProg, lineProg, dustProg, glowProg].forEach((p) => ctx.deleteProgram(p));
  });

  const bgU = collectUniforms(bgProg, [
    'uRes',
    'uTime',
    'uScroll',
    'uPointer',
    'uBgTop',
    'uBgBottom',
    'uMoonColor',
    'uTint',
    'uBurst',
  ]);
  const blockU = collectUniforms(blockProg, [
    'uViewProj',
    'uTime',
    'uBurst',
    'uCamPos',
    'uGold',
    'uPatina',
    'uIce',
    'uPink',
    'uFog',
    'uFogNear',
    'uFogFar',
    'uSurfaceTex',
  ]);
  const lineU = collectUniforms(lineProg, [
    'uViewProj',
    'uTime',
    'uBurst',
    'uLineBoost',
    'uGold',
    'uPatina',
    'uIce',
    'uPink',
  ]);
  const dustU = collectUniforms(dustProg, [
    'uViewProj',
    'uCamRight',
    'uCamUp',
    'uTime',
    'uDustBoost',
    'uGold',
    'uPatina',
    'uIce',
    'uPink',
  ]);
  const glowU = collectUniforms(glowProg, [
    'uViewProj',
    'uCamRight',
    'uCamUp',
    'uTime',
    'uPulseBoost',
    'uGold',
    'uPatina',
    'uIce',
    'uPink',
  ]);

  /* ---------- scene + GPU buffers ---------- */

  const quality: 'low' | 'high' =
    window.innerWidth < 768 ||
    (typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
      ? 'low'
      : 'high';
  const scene: SceneData = buildScene(quality);
  const blocks = scene.blocks;
  const N = blocks.length;
  const lineCount = scene.lines.length / 7;
  const dustCount = scene.dust.length / 7;
  const glowCount = scene.glows.length / 6;

  const staticParams = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    staticParams[i * 2] = blocks[i].seed;
    staticParams[i * 2 + 1] = blocks[i].tone;
  }
  const instanceData = new Float32Array(N * 16);
  const book = buildBookGeometry();

  const buffers: WebGLBuffer[] = [];
  const vaos: WebGLVertexArrayObject[] = [];
  cleanups.push(() => {
    vaos.forEach((v) => ctx.deleteVertexArray(v));
    buffers.forEach((b) => ctx.deleteBuffer(b));
  });

  function makeBuffer(data: BufferSource | number, usage: number = ctx.STATIC_DRAW) {
    const buffer = ctx.createBuffer();
    ctx.bindBuffer(ctx.ARRAY_BUFFER, buffer);
    if (typeof data === 'number') {
      ctx.bufferData(ctx.ARRAY_BUFFER, data, usage);
    } else {
      ctx.bufferData(ctx.ARRAY_BUFFER, data, usage);
    }
    if (buffer) buffers.push(buffer);
    return buffer;
  }

  const emptyVao = ctx.createVertexArray();
  if (emptyVao) vaos.push(emptyVao);

  const blockVao = ctx.createVertexArray();
  if (blockVao) vaos.push(blockVao);
  ctx.bindVertexArray(blockVao);
  makeBuffer(book.data);
  ctx.enableVertexAttribArray(0);
  ctx.vertexAttribPointer(0, 3, ctx.FLOAT, false, 24, 0);
  ctx.enableVertexAttribArray(1);
  ctx.vertexAttribPointer(1, 3, ctx.FLOAT, false, 24, 12);
  const ctxIndexBuf = ctx.createBuffer();
  if (ctxIndexBuf) buffers.push(ctxIndexBuf);
  ctx.bindBuffer(ctx.ELEMENT_ARRAY_BUFFER, ctxIndexBuf);
  ctx.bufferData(ctx.ELEMENT_ARRAY_BUFFER, book.indices, ctx.STATIC_DRAW);

  makeBuffer(staticParams);
  ctx.enableVertexAttribArray(7);
  ctx.vertexAttribPointer(7, 2, ctx.FLOAT, false, 8, 0);
  ctx.vertexAttribDivisor(7, 1);

  const instBuf = makeBuffer(instanceData.byteLength, ctx.DYNAMIC_DRAW);
  const instStride = 16 * 4;
  for (let k = 0; k < 4; k++) {
    const loc = 3 + k;
    ctx.enableVertexAttribArray(loc);
    ctx.vertexAttribPointer(loc, 4, ctx.FLOAT, false, instStride, k * 16);
    ctx.vertexAttribDivisor(loc, 1);
  }
  ctx.bindVertexArray(null);

  const lineVao = ctx.createVertexArray();
  if (lineVao) vaos.push(lineVao);
  ctx.bindVertexArray(lineVao);
  makeBuffer(scene.lines);
  ctx.enableVertexAttribArray(0);
  ctx.vertexAttribPointer(0, 3, ctx.FLOAT, false, 28, 0);
  ctx.enableVertexAttribArray(1);
  ctx.vertexAttribPointer(1, 4, ctx.FLOAT, false, 28, 12);
  ctx.bindVertexArray(null);

  const quadData = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);

  const dustVao = ctx.createVertexArray();
  if (dustVao) vaos.push(dustVao);
  ctx.bindVertexArray(dustVao);
  makeBuffer(quadData);
  ctx.enableVertexAttribArray(0);
  ctx.vertexAttribPointer(0, 2, ctx.FLOAT, false, 8, 0);
  makeBuffer(scene.dust);
  ctx.enableVertexAttribArray(1);
  ctx.vertexAttribPointer(1, 3, ctx.FLOAT, false, 28, 0);
  ctx.vertexAttribDivisor(1, 1);
  ctx.enableVertexAttribArray(2);
  ctx.vertexAttribPointer(2, 1, ctx.FLOAT, false, 28, 12);
  ctx.vertexAttribDivisor(2, 1);
  ctx.enableVertexAttribArray(3);
  ctx.vertexAttribPointer(3, 1, ctx.FLOAT, false, 28, 16);
  ctx.vertexAttribDivisor(3, 1);
  ctx.enableVertexAttribArray(4);
  ctx.vertexAttribPointer(4, 1, ctx.FLOAT, false, 28, 20);
  ctx.vertexAttribDivisor(4, 1);
  ctx.enableVertexAttribArray(5);
  ctx.vertexAttribPointer(5, 1, ctx.FLOAT, false, 28, 24);
  ctx.vertexAttribDivisor(5, 1);
  ctx.bindVertexArray(null);

  const glowVao = ctx.createVertexArray();
  if (glowVao) vaos.push(glowVao);
  ctx.bindVertexArray(glowVao);
  makeBuffer(quadData);
  ctx.enableVertexAttribArray(0);
  ctx.vertexAttribPointer(0, 2, ctx.FLOAT, false, 8, 0);
  makeBuffer(scene.glows);
  ctx.enableVertexAttribArray(1);
  ctx.vertexAttribPointer(1, 3, ctx.FLOAT, false, 24, 0);
  ctx.vertexAttribDivisor(1, 1);
  ctx.enableVertexAttribArray(2);
  ctx.vertexAttribPointer(2, 1, ctx.FLOAT, false, 24, 12);
  ctx.vertexAttribDivisor(2, 1);
  ctx.enableVertexAttribArray(3);
  ctx.vertexAttribPointer(3, 1, ctx.FLOAT, false, 24, 16);
  ctx.vertexAttribDivisor(3, 1);
  ctx.enableVertexAttribArray(4);
  ctx.vertexAttribPointer(4, 1, ctx.FLOAT, false, 24, 20);
  ctx.vertexAttribDivisor(4, 1);
  ctx.bindVertexArray(null);

  const surfaceTexture = ctx.createTexture();
  if (surfaceTexture) {
    ctx.bindTexture(ctx.TEXTURE_2D, surfaceTexture);
    ctx.texImage2D(
      ctx.TEXTURE_2D,
      0,
      ctx.RGBA,
      SURFACE_TEXTURE_SIZE,
      SURFACE_TEXTURE_SIZE,
      0,
      ctx.RGBA,
      ctx.UNSIGNED_BYTE,
      buildSurfaceTexture(SURFACE_TEXTURE_SIZE),
    );
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR_MIPMAP_LINEAR);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR);
    ctx.generateMipmap(ctx.TEXTURE_2D);
    const aniso = ctx.getExtension('EXT_texture_filter_anisotropic') as {
      MAX_TEXTURE_MAX_ANISOTROPY_EXT: number;
      TEXTURE_MAX_ANISOTROPY_EXT: number;
    } | null;
    if (aniso) {
      const maxAniso = ctx.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number;
      ctx.texParameterf(ctx.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxAniso));
    }
    ctx.bindTexture(ctx.TEXTURE_2D, null);
    cleanups.push(() => ctx.deleteTexture(surfaceTexture));
  }

  /* ---------- state ---------- */

  let pendingWidth = 1;
  let pendingHeight = 1;
  const state = {
    aspect: 1,
    p: 0,
    scrollEnergy: 0,
    tilt: 0,
    prevScroll: window.scrollY || 0,
  };
  const pointer = {
    tx: 0,
    ty: 0,
    x: 0,
    y: 0,
    active: 0,
    activeTarget: 0,
  };
  const pulse = { active: false, start: 0, origin: [0, 0, 0] as Vec3 };
  let lastPointerWorld: Vec3 = [0, 0, 0];

  const projMat = new Float32Array(16);
  const viewMat = new Float32Array(16);
  const viewProjMat = new Float32Array(16);

  const t0 = performance.now();
  let lastNow = 0;
  let rafId = 0;
  let running = false;
  let visible = true;
  let ready = false;

  function applyCanvasSize() {
    if (canvas.width !== pendingWidth || canvas.height !== pendingHeight) {
      canvas.width = pendingWidth;
      canvas.height = pendingHeight;
    }
    state.aspect = Math.max(1, canvas.width) / Math.max(1, canvas.height);
  }

  function resizeCanvas() {
    const wCss = canvas.clientWidth || window.innerWidth || 1;
    const hCss = canvas.clientHeight || window.innerHeight || 1;
    const maxDpr = window.innerWidth < 768 ? 1.5 : 1.75;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    pendingWidth = Math.max(1, Math.round(wCss * dpr));
    pendingHeight = Math.max(1, Math.round(hCss * dpr));
    applyCanvasSize();
  }

  function writeModel(
    o: number,
    px: number,
    py: number,
    pz: number,
    sx: number,
    sy: number,
    sz: number,
    rx: number,
    ry: number,
    rz: number,
  ) {
    const cx = Math.cos(rx);
    const sxr = Math.sin(rx);
    const cy = Math.cos(ry);
    const syr = Math.sin(ry);
    const cz = Math.cos(rz);
    const szr = Math.sin(rz);
    const m00 = cz * cy;
    const m10 = szr * cy;
    const m20 = -syr;
    const m01 = cz * syr * sxr - szr * cx;
    const m11 = szr * syr * sxr + cz * cx;
    const m21 = cy * sxr;
    const m02 = cz * syr * cx + szr * sxr;
    const m12 = szr * syr * cx - cz * sxr;
    const m22 = cy * cx;
    instanceData[o] = m00 * sx;
    instanceData[o + 1] = m10 * sx;
    instanceData[o + 2] = m20 * sx;
    instanceData[o + 3] = 0;
    instanceData[o + 4] = m01 * sy;
    instanceData[o + 5] = m11 * sy;
    instanceData[o + 6] = m21 * sy;
    instanceData[o + 7] = 0;
    instanceData[o + 8] = m02 * sz;
    instanceData[o + 9] = m12 * sz;
    instanceData[o + 10] = m22 * sz;
    instanceData[o + 11] = 0;
    instanceData[o + 12] = px;
    instanceData[o + 13] = py;
    instanceData[o + 14] = pz;
    instanceData[o + 15] = 1;
  }

  function updateBlocks(t: number) {
    let o = 0;

    for (let i = 0; i < N; i++) {
      const b = blocks[i];
      let x: number;
      let y: number;
      let z: number;
      if (b.orbit) {
        const a = b.orbit.phase + t * b.orbit.speed * 0.32;
        const ca = Math.cos(a) * b.orbit.radius;
        const sa = Math.sin(a) * b.orbit.radius;
        x = b.orbit.c[0] + b.orbit.u[0] * ca + b.orbit.v[0] * sa;
        y = b.orbit.c[1] + b.orbit.u[1] * ca + b.orbit.v[1] * sa;
        z = b.orbit.c[2] + b.orbit.u[2] * ca + b.orbit.v[2] * sa;
      } else {
        x = b.x;
        y = b.y;
        z = b.z;
        if (b.bob) y += Math.sin(t * b.bobSpeed * 0.55 + b.bobPhase) * b.bob * 0.55;
      }

      writeModel(o, x, y, z, b.sx, b.sy, b.sz, b.rx, b.ry, b.rz);
      o += 16;
    }
  }

  function renderFrame(now: number, rawP: number, dt: number, interactive: boolean) {
    const tSec = interactive ? Math.max(0, (now - t0) / 1000) : 0;

    if (interactive) {
      const kP = dt > 0 ? 1 - Math.exp(-dt * 5.5) : 1;
      state.p += (rawP - state.p) * kP;

      const rawScroll = window.scrollY || 0;
      const sv = dt > 0 ? (rawScroll - state.prevScroll) / dt : 0;
      state.prevScroll = rawScroll;
      const instH = Math.max(320, window.innerHeight);
      const norm = clamp(sv / (instH * 1.9), -1.2, 1.2);
      state.tilt += (norm - state.tilt) * (1 - Math.exp(-dt * 3.4));
      const targetE = clamp(Math.abs(norm), 0, 1);
      state.scrollEnergy +=
        (targetE - state.scrollEnergy) * (1 - Math.exp(-dt * (targetE > state.scrollEnergy ? 12 : 2.6)));

      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 8.5));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 8.5));
      pointer.active += (pointer.activeTarget - pointer.active) * (1 - Math.exp(-dt * 4.5));

      if (pulse.active && tSec - pulse.start > 2.4) pulse.active = false;
    } else {
      state.p = 0;
      state.scrollEnergy = 0;
      state.tilt = 0;
      pointer.x = 0;
      pointer.y = 0;
      pointer.active = 0;
    }

    const palette = getPalette();
    const e = sstep(clamp(state.p, 0, 1));
    const camBase = mix3(CAM_A.cam, CAM_B.cam, e);
    const targetBase = mix3(CAM_A.target, CAM_B.target, e);

    const fwd0 = norm3(sub3(targetBase, camBase));
    const right0 = norm3(cross3(fwd0, [0, 1, 0]));
    const up0 = cross3(right0, fwd0);
    const px = interactive ? pointer.x * pointer.active : 0;
    const py = interactive ? pointer.y * pointer.active : 0;
    const idleX = interactive ? Math.sin(tSec * 0.13) * 0.1 : 0;
    const idleY = interactive ? Math.cos(tSec * 0.1) * 0.08 : 0;

    const eye: Vec3 = [
      camBase[0] + right0[0] * px * 0.62 + up0[0] * py * 0.34 + idleX,
      camBase[1] + right0[1] * px * 0.62 + up0[1] * py * 0.34 + idleY,
      camBase[2] + right0[2] * px * 0.62 + up0[2] * py * 0.34,
    ];
    const target: Vec3 = [
      targetBase[0] + right0[0] * px * 0.12 + up0[0] * py * 0.08,
      targetBase[1] + right0[1] * px * 0.12 + up0[1] * py * 0.08,
      targetBase[2] + right0[2] * px * 0.12 + up0[2] * py * 0.08,
    ];
    const roll = interactive ? -state.tilt * 0.05 - px * 0.025 : 0;
    const upVec: Vec3 = [Math.sin(roll), Math.cos(roll), 0];

    lookAt(viewMat, eye, target, upVec);
    perspective(projMat, FOV, state.aspect, 0.1, 140);
    mul4(viewProjMat, projMat, viewMat);

    const dir = norm3(
      add3(add3(fwd0, scale3(right0, px * TAN_HALF * state.aspect)), scale3(up0, py * TAN_HALF)),
    );
    lastPointerWorld = [eye[0] + dir[0] * 10.2, eye[1] + dir[1] * 10.2, eye[2] + dir[2] * 10.2];

    const pulseAge = interactive && pulse.active ? tSec - pulse.start : 99;
    const pulseGlobal = pulse.active && pulseAge >= 0 ? clamp(1 - pulseAge / 1.1, 0, 1) : 0;
    const burstAmt =
      interactive && pulse.active && pulseAge >= 0 ? Math.pow(clamp(1 - pulseAge / 0.7, 0, 1), 1.35) : 0;
    const lineBoost = 1 + state.scrollEnergy * 0.3 + pulseGlobal * 0.45 + pointer.active * 0.06;
    const dustBoost = 1 + state.scrollEnergy * 0.2 + pulseGlobal * 0.28;
    const pulseBoost = pulseGlobal * 0.55 + state.scrollEnergy * 0.1;

    updateBlocks(tSec);
    applyCanvasSize();

    ctx.viewport(0, 0, canvas.width, canvas.height);
    ctx.clearColor(0.028, 0.03, 0.04, 1);
    ctx.depthMask(true);
    ctx.clear(ctx.COLOR_BUFFER_BIT | ctx.DEPTH_BUFFER_BIT);
    ctx.disable(ctx.DEPTH_TEST);
    ctx.disable(ctx.BLEND);
    ctx.disable(ctx.CULL_FACE);

    ctx.useProgram(bgProg);
    ctx.uniform2f(bgU.uRes, canvas.width, canvas.height);
    ctx.uniform1f(bgU.uTime, tSec);
    ctx.uniform1f(bgU.uScroll, state.p);
    ctx.uniform2f(bgU.uPointer, px, py);
    ctx.uniform3fv(bgU.uBgTop, palette.bgTop);
    ctx.uniform3fv(bgU.uBgBottom, palette.bgBottom);
    ctx.uniform3fv(bgU.uMoonColor, palette.moon);
    ctx.uniform3fv(bgU.uTint, palette.tint);
    ctx.uniform1f(bgU.uBurst, burstAmt);
    ctx.bindVertexArray(emptyVao);
    ctx.drawArrays(ctx.TRIANGLES, 0, 3);

    ctx.enable(ctx.DEPTH_TEST);
    ctx.depthFunc(ctx.LEQUAL);
    ctx.depthMask(true);

    ctx.bindBuffer(ctx.ARRAY_BUFFER, instBuf);
    ctx.bufferSubData(ctx.ARRAY_BUFFER, 0, instanceData);

    ctx.useProgram(blockProg);
    ctx.uniformMatrix4fv(blockU.uViewProj, false, viewProjMat);
    ctx.uniform1f(blockU.uTime, tSec);
    ctx.uniform1f(blockU.uBurst, burstAmt);
    ctx.uniform3fv(blockU.uCamPos, eye);
    ctx.uniform3fv(blockU.uGold, palette.gold);
    ctx.uniform3fv(blockU.uPatina, palette.patina);
    ctx.uniform3fv(blockU.uIce, palette.ice);
    ctx.uniform3fv(blockU.uPink, palette.pink);
    ctx.uniform3fv(blockU.uFog, palette.fog);
    ctx.uniform1f(blockU.uFogNear, 11);
    ctx.uniform1f(blockU.uFogFar, 62);
    ctx.activeTexture(ctx.TEXTURE0);
    ctx.bindTexture(ctx.TEXTURE_2D, surfaceTexture);
    ctx.uniform1i(blockU.uSurfaceTex, 0);
    ctx.bindVertexArray(blockVao);
    ctx.drawElementsInstanced(ctx.TRIANGLES, book.count, ctx.UNSIGNED_SHORT, 0, N);

    ctx.enable(ctx.BLEND);
    ctx.blendFunc(ctx.SRC_ALPHA, ctx.ONE);
    ctx.depthMask(false);

    ctx.useProgram(lineProg);
    ctx.uniformMatrix4fv(lineU.uViewProj, false, viewProjMat);
    ctx.uniform1f(lineU.uTime, tSec);
    ctx.uniform1f(lineU.uBurst, burstAmt);
    ctx.uniform1f(lineU.uLineBoost, lineBoost);
    ctx.uniform3fv(lineU.uGold, palette.gold);
    ctx.uniform3fv(lineU.uPatina, palette.patina);
    ctx.uniform3fv(lineU.uIce, palette.ice);
    ctx.uniform3fv(lineU.uPink, palette.pink);
    ctx.bindVertexArray(lineVao);
    ctx.drawArrays(ctx.LINES, 0, lineCount);

    ctx.useProgram(dustProg);
    ctx.uniformMatrix4fv(dustU.uViewProj, false, viewProjMat);
    ctx.uniform3fv(dustU.uCamRight, right0);
    ctx.uniform3fv(dustU.uCamUp, up0);
    ctx.uniform1f(dustU.uTime, tSec);
    ctx.uniform1f(dustU.uDustBoost, dustBoost);
    ctx.uniform3fv(dustU.uGold, palette.gold);
    ctx.uniform3fv(dustU.uPatina, palette.patina);
    ctx.uniform3fv(dustU.uIce, palette.ice);
    ctx.uniform3fv(dustU.uPink, palette.ice);
    ctx.bindVertexArray(dustVao);
    ctx.drawArraysInstanced(ctx.TRIANGLES, 0, 6, dustCount);

    ctx.disable(ctx.DEPTH_TEST);
    ctx.useProgram(glowProg);
    ctx.uniformMatrix4fv(glowU.uViewProj, false, viewProjMat);
    ctx.uniform3fv(glowU.uCamRight, right0);
    ctx.uniform3fv(glowU.uCamUp, up0);
    ctx.uniform1f(glowU.uTime, tSec);
    ctx.uniform1f(glowU.uPulseBoost, pulseBoost);
    ctx.uniform3fv(glowU.uGold, palette.gold);
    ctx.uniform3fv(glowU.uPatina, palette.patina);
    ctx.uniform3fv(glowU.uIce, palette.ice);
    ctx.uniform3fv(glowU.uPink, palette.pink);
    ctx.bindVertexArray(glowVao);
    ctx.drawArraysInstanced(ctx.TRIANGLES, 0, 6, glowCount);

    ctx.bindVertexArray(null);
    ctx.depthMask(true);
    ctx.disable(ctx.BLEND);
  }

  function heroProgress() {
    const rect = heroEl.getBoundingClientRect();
    const total = Math.max(1, heroEl.offsetHeight - window.innerHeight);
    return clamp(-rect.top / total, 0, 1);
  }

  function settleReady() {
    if (ready) return;
    ready = true;
    onReady?.();
  }

  function loop(now: number) {
    if (destroyed) return;
    if (!visible || document.hidden) {
      running = false;
      rafId = 0;
      return;
    }
    const dt = lastNow ? Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;
    renderFrame(now, heroProgress(), dt, true);
    settleReady();
    rafId = window.requestAnimationFrame(loop);
  }

  function kick() {
    if (destroyed || reducedMotion || running || !visible || document.hidden) return;
    running = true;
    lastNow = 0;
    rafId = window.requestAnimationFrame(loop);
  }

  function triggerPulse() {
    if (reducedMotion) return;
    const tSec = Math.max(0, (performance.now() - t0) / 1000);
    pulse.active = true;
    pulse.start = tSec;
    pulse.origin = [lastPointerWorld[0], lastPointerWorld[1], lastPointerWorld[2]];
  }

  function onMove(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = -((event.clientY / window.innerHeight) * 2 - 1);
    pointer.activeTarget = 1;
  }

  function onDown(event: PointerEvent) {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button')) return;
    triggerPulse();
  }

  function onLeave() {
    pointer.activeTarget = 0;
  }

  /* ---------- observers + listeners ---------- */

  let resizeObserver: ResizeObserver | null = null;
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.devicePixelContentBoxSize?.length) {
          pendingWidth = Math.max(1, entry.devicePixelContentBoxSize[0].inlineSize);
          pendingHeight = Math.max(1, entry.devicePixelContentBoxSize[0].blockSize);
        } else {
          const maxDpr = window.innerWidth < 768 ? 1.5 : 1.75;
          const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
          pendingWidth = Math.max(1, Math.round(entry.contentRect.width * dpr));
          pendingHeight = Math.max(1, Math.round(entry.contentRect.height * dpr));
        }
        state.aspect = pendingWidth / pendingHeight;
      }
      if (reducedMotion) {
        applyCanvasSize();
        renderFrame(t0, 0, 0, false);
      }
    });
    try {
      resizeObserver.observe(canvas, { box: 'device-pixel-content-box' });
    } catch {
      resizeObserver.observe(canvas);
    }
    cleanups.push(() => resizeObserver?.disconnect());
  }
  listen(window, 'resize', resizeCanvas, { passive: true });

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    destroyed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    cleanups.forEach((fn) => fn());
    cleanups.length = 0;
    onContextLost?.();
  };
  canvas.addEventListener('webglcontextlost', handleContextLost);
  cleanups.push(() => canvas.removeEventListener('webglcontextlost', handleContextLost));

  resizeCanvas();

  if (reducedMotion) {
    renderFrame(t0, 0, 0, false);
    settleReady();
    return {
      destroy() {
        destroyed = true;
        cleanups.forEach((fn) => fn());
        cleanups.length = 0;
      },
    };
  }

  listenEl(heroEl, 'pointermove', onMove, { passive: true });
  listenEl(heroEl, 'pointerdown', onDown, { passive: true });
  listenEl(heroEl, 'pointerleave', onLeave, { passive: true });
  listen(window, 'scroll', () => kick(), { passive: true });
  const onVisibility = () => {
    if (!document.hidden) kick();
  };
  document.addEventListener('visibilitychange', onVisibility);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible = entry.isIntersecting;
          if (visible) kick();
        }
      },
      { threshold: 0.01 },
    );
    io.observe(heroEl);
    cleanups.push(() => io.disconnect());
  }

  kick();

  return {
    destroy() {
      destroyed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      cleanups.forEach((fn) => fn());
      cleanups.length = 0;
    },
  };
}
