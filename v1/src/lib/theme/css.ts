import type { ThemeColors, ThemeConfig } from './schema';

function colorDeclarations(colors: ThemeColors): string {
  return Object.entries(colors)
    .map(([role, value]) => `--${role}: ${value};`)
    .join(' ');
}

export function buildThemeCss(config: ThemeConfig): string {
  const blocks: string[] = [];

  for (const [name, preset] of Object.entries(config.presets)) {
    const selector = name === config.default ? `:root, [data-theme="${name}"]` : `[data-theme="${name}"]`;
    blocks.push(`${selector} { ${colorDeclarations(preset.colors)} }`);
  }

  return blocks.join('\n');
}
