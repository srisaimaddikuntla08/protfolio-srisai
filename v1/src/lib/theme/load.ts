import fs from 'node:fs';
import path from 'node:path';
import { ThemeConfigSchema, type ThemeConfig } from './schema';

let cached: ThemeConfig | null = null;

export function getThemeConfig(): ThemeConfig {
  if (cached) return cached;

  const filePath = path.join(process.cwd(), 'content', 'theme.json');
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new Error(`Failed to read ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
  }

  const result = ThemeConfigSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n  ');
    throw new Error(`Invalid theme configuration in ${filePath}:\n  ${details}`);
  }

  cached = result.data;
  return cached;
}
