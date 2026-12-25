import { mulberry32 } from './math';

export const SURFACE_TEXTURE_SIZE = 512;

function fade(t: number) {
  return t * t * (3 - 2 * t);
}

function hash2(ix: number, iy: number, seed: number) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, seed: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fade(fx);
  const v = fade(fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, seed: number, octaves: number) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 17.3);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function buildSurfaceTexture(size = SURFACE_TEXTURE_SIZE): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(new ArrayBuffer(size * size * 4));
  const rng = mulberry32(0x7c0ffee);
  let offset = 0;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const grainPixel = rng();
      const fibreBig = fbm(u * 6, v * 8, 3.1, 3);
      const fibreFine = fbm(u * 46, v * 52, 17.4, 2);
      const paper = clamp01(
        0.5 + (fibreBig - 0.5) * 0.85 + (fibreFine - 0.5) * 0.55 + (grainPixel - 0.5) * 0.18,
      );

      const warp = Math.sin((u * 92 + fbm(u * 4, v * 10, 7.7, 2) * 2.4) * Math.PI * 2);
      const weft = Math.sin((v * 104 + fbm(u * 12, v * 4, 11.9, 2) * 2.1) * Math.PI * 2);
      const cloth = clamp01(
        0.5 +
          (warp * weft * 0.5 + (warp + weft) * 0.1) * 0.8 +
          (fibreBig - 0.5) * 0.22 +
          (grainPixel - 0.5) * 0.08,
      );

      const brushedLong = fbm(u * 3.5, v * 56, 23.6, 2);
      const brushedFine = fbm(u * 14, v * 140, 31.2, 2);
      const foil = clamp01(
        0.5 + (brushedLong - 0.5) * 0.9 + (brushedFine - 0.5) * 0.55 + (grainPixel - 0.5) * 0.12,
      );

      data[offset++] = Math.round(paper * 255);
      data[offset++] = Math.round(cloth * 255);
      data[offset++] = Math.round(foil * 255);
      data[offset++] = 255;
    }
  }

  return data;
}
