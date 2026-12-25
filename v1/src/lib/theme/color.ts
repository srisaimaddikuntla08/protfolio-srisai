import type { ThemePreset } from './schema';

export type Rgb = [number, number, number];

let colorCtx: CanvasRenderingContext2D | null | undefined;
const colorCache = new Map<string, Rgb>();

function getColorContext() {
  if (typeof document === 'undefined') return null;
  if (colorCtx === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    colorCtx = canvas.getContext('2d', { willReadFrequently: true });
  }
  return colorCtx ?? null;
}

/**
 * Resolves any CSS colour (hex, rgb, oklch) to sRGB floats via the browser's
 * own colour parser. Cached per colour string.
 */
export function cssColorToRgb(color: string): Rgb {
  const cached = colorCache.get(color);
  if (cached) return cached;

  const ctx = getColorContext();
  if (!ctx) return [0, 0, 0];

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000000';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const data = ctx.getImageData(0, 0, 1, 1).data;
  const rgb: Rgb = [data[0] / 255, data[1] / 255, data[2] / 255];
  colorCache.set(color, rgb);
  return rgb;
}

export function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function scaleRgb(color: Rgb, factor: number): Rgb {
  return [color[0] * factor, color[1] * factor, color[2] * factor];
}

export type FieldPalette = {
  gold: Rgb;
  patina: Rgb;
  ice: Rgb;
  pink: Rgb;
  ink: Rgb;
  butter: Rgb;
  cream: Rgb;
  bgTop: Rgb;
  bgBottom: Rgb;
  moon: Rgb;
  tint: Rgb;
  fog: Rgb;
};

export function resolveFieldPalette(preset: ThemePreset): FieldPalette {
  const c = (role: keyof ThemePreset['colors']) => cssColorToRgb(preset.colors[role]);
  const ink = c('ink');
  const cream = c('cream');
  const lime = c('lime');
  const blue = c('blue');
  const butter = c('butter');
  const pink = c('pink');

  return {
    gold: lime,
    patina: blue,
    ice: cream,
    pink,
    ink,
    butter,
    cream,
    bgTop: scaleRgb(mixRgb(ink, blue, 0.22), 0.9),
    bgBottom: scaleRgb(ink, 0.85),
    moon: mixRgb(cream, butter, 0.28),
    tint: mixRgb(lime, blue, 0.55),
    fog: mixRgb(ink, blue, 0.2),
  };
}

export type SurfacePalette = {
  base: Rgb;
  a: Rgb;
  b: Rgb;
  c: Rgb;
};

export type SurfaceKey = 'light' | 'dark' | 'lime' | 'bridge';
export type SurfacePalettes = Record<SurfaceKey, SurfacePalette>;

export function resolveSurfacePalettes(preset: ThemePreset): SurfacePalettes {
  const c = (role: keyof ThemePreset['colors']) => cssColorToRgb(preset.colors[role]);

  return {
    light: { base: c('ink'), a: c('blue'), b: c('magenta'), c: c('pink') },
    dark: { base: c('lime'), a: c('blue'), b: c('cream'), c: c('pink') },
    lime: { base: c('ink'), a: c('blue'), b: c('magenta'), c: c('ink') },
    bridge: { base: c('ink'), a: c('blue'), b: c('ink'), c: c('blue') },
  };
}
