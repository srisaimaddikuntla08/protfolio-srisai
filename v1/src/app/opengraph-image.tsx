import { ImageResponse } from 'next/og';
import { getThemeConfig } from '@/lib/theme/load';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Srisai Maddikuntla, software engineer';

export default function OpenGraphImage() {
  const themeConfig = getThemeConfig();
  const colors = themeConfig.presets[themeConfig.default].colors;

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 64,
        background: colors.ink,
        color: colors.cream,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 22,
          letterSpacing: 4,
          color: colors.dim,
        }}
      >
        <span>SOFTWARE ENGINEER · INDIA</span>
        <span>OPEN TO SOFTWARE ENGINEERING ROLES</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 0.92 }}>
        <span style={{ fontSize: 132, fontWeight: 900, letterSpacing: -2, whiteSpace: 'nowrap' }}>
          SRISAI
        </span>
        <span
          style={{
            fontSize: 132,
            fontWeight: 900,
            letterSpacing: -2,
            whiteSpace: 'nowrap',
            color: colors.lime,
          }}
        >
          MADDIKUNTLA
        </span>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 24,
          color: colors.dim,
        }}
      >
        <span>React · TypeScript · Java · Spring Boot · Full-stack web</span>
      </div>
    </div>,
    size,
  );
}
