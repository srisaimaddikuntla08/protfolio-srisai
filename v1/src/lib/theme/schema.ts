import { z } from 'zod';

export const THEME_COLOR_ROLES = [
  'ink',
  'ink-2',
  'cream',
  'cream-2',
  'dim',
  'lime',
  'blue',
  'butter',
  'pink',
  'pink-soft',
  'pink-mid',
  'magenta',
  'mint',
] as const;

export type ThemeColorRole = (typeof THEME_COLOR_ROLES)[number];

const color = z.string().trim().min(1, 'Colour value is required');

export const ThemeColorsSchema = z.object({
  ink: color,
  'ink-2': color,
  cream: color,
  'cream-2': color,
  dim: color,
  lime: color,
  blue: color,
  butter: color,
  pink: color,
  'pink-soft': color,
  'pink-mid': color,
  magenta: color,
  mint: color,
});

export const ThemePresetSchema = z.object({
  label: z.string().min(1),
  colors: ThemeColorsSchema,
});

const themeKey = z
  .string()
  .regex(/^[a-z0-9-]+$/, 'Theme keys may only contain lowercase letters, numbers and dashes');

export const ThemeConfigSchema = z
  .object({
    default: themeKey,
    presets: z.record(themeKey, ThemePresetSchema),
  })
  .refine((config) => Object.prototype.hasOwnProperty.call(config.presets, config.default), {
    message: 'Theme default must match a key in presets',
    path: ['default'],
  });

export type ThemeConfig = z.infer<typeof ThemeConfigSchema>;
export type ThemePreset = z.infer<typeof ThemePresetSchema>;
export type ThemeColors = z.infer<typeof ThemeColorsSchema>;
