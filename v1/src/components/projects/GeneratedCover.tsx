import type { ReactNode } from 'react';
import type { Pattern, Tone } from '@/lib/content/schema';
import { mulberry32 } from '@/lib/field/math';

type GeneratedCoverProps = {
  pattern: Pattern;
  tone: Tone;
  slug: string;
  name: string;
  decorative?: boolean;
  className?: string;
};

function hashString(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic, theme-aware default cover artwork. Rendered as inline SVG so
 * it scales cleanly in rail panels, hackathon cards and the dossier slot.
 */
export function GeneratedCover({ pattern, tone, slug, name, decorative, className }: GeneratedCoverProps) {
  const rand = mulberry32(hashString(`${slug}:${pattern}`));
  const uid = `cover-${slug}-${pattern}`;
  const svgProps = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img' as const, 'aria-label': `Generative cover artwork for ${name}` };

  const art: ReactNode[] = [];

  if (pattern === 'cells') {
    const cols = 5;
    const rows = 3;
    const padX = 78;
    const padY = 76;
    const gap = 16;
    const cw = (800 - padX * 2 - gap * (cols - 1)) / cols;
    const ch = (450 - padY * 2 - gap * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = padX + c * (cw + gap);
        const y = padY + r * (ch + gap) + Math.sin((r + 1) * (c + 2)) * 9;
        const pick = rand();
        art.push(
          <g key={`cell-${r}-${c}`}>
            <rect
              x={x}
              y={y}
              width={cw}
              height={ch}
              rx={16}
              fill={pick > 0.7 ? 'var(--tone-art)' : pick > 0.42 ? 'var(--tone-art-2)' : 'none'}
              stroke={pick > 0.42 ? 'none' : 'var(--tone-fg)'}
              strokeWidth={4}
            />
            <circle
              cx={x + cw * 0.72}
              cy={y + ch * 0.32}
              r={7 + rand() * 7}
              fill={pick > 0.7 ? 'var(--tone-fg)' : 'var(--tone-art)'}
            />
          </g>,
        );
      }
    }
    art.push(
      <g key="cells-orbit">
        <circle cx={600} cy={130} r={88} fill="none" stroke="var(--tone-fg)" strokeWidth={6} />
        <circle cx={600} cy={130} r={48} fill="var(--tone-art)" />
      </g>,
    );
  } else if (pattern === 'rings') {
    const cx = 400;
    const cy = 225;
    art.push(
      <g key="rings-cross" stroke="var(--tone-fg)" strokeWidth={2.5} opacity={0.8}>
        <line x1={70} y1={cy} x2={730} y2={cy} />
        <line x1={cx} y1={40} x2={cx} y2={410} />
      </g>,
    );
    const colors = ['var(--tone-art)', 'var(--tone-art-2)', 'var(--tone-fg)'];
    for (let i = 0; i < 7; i++) {
      const rad = 56 + i * 38;
      art.push(
        <path
          key={`ring-${i}`}
          d={`M ${cx + Math.cos(-0.4 + i * 0.11) * rad} ${cy + Math.sin(-0.4 + i * 0.11) * rad} A ${rad} ${rad} 0 1 1 ${cx + Math.cos(4.5 + i * 0.08) * rad} ${cy + Math.sin(4.5 + i * 0.08) * rad}`}
          fill="none"
          stroke={colors[i % colors.length]}
          strokeWidth={i % 3 === 0 ? 20 : 8}
          strokeLinecap="round"
        />,
      );
    }
    art.push(<circle key="rings-core" cx={cx} cy={cy} r={30} fill="var(--tone-art)" />);
    for (let i = 0; i < 6; i++) {
      art.push(
        <circle
          key={`rings-dot-${i}`}
          cx={110 + i * 116}
          cy={i % 2 === 0 ? 96 : 354}
          r={7 + (i % 3) * 3}
          fill={colors[(i + 1) % colors.length]}
        />,
      );
    }
  } else if (pattern === 'bars') {
    const base = 366;
    art.push(
      <line key="bars-base" x1={72} y1={base} x2={728} y2={base} stroke="var(--tone-fg)" strokeWidth={4} />,
    );
    for (let i = 0; i < 9; i++) {
      const bw = 44;
      const x = 96 + i * 72;
      const bh = 56 + rand() * 226;
      art.push(
        <rect
          key={`bar-${i}`}
          x={x}
          y={base - bh}
          width={bw}
          height={bh}
          rx={11}
          fill={i % 3 === 0 ? 'var(--tone-art)' : i % 3 === 1 ? 'var(--tone-art-2)' : 'var(--tone-fg)'}
        />,
      );
    }
    art.push(
      <g key="bars-coin">
        <circle cx={150} cy={106} r={62} fill="var(--tone-art-2)" stroke="var(--tone-fg)" strokeWidth={6} />
        <text
          x={150}
          y={132}
          textAnchor="middle"
          fontSize={72}
          fontWeight={800}
          fill="var(--tone-fg)"
          style={{ fontFamily: 'var(--type-display)' }}
        >
          $
        </text>
      </g>,
    );
  } else if (pattern === 'blocks') {
    const pad = 84;
    const cols = 4;
    const rows = 3;
    const gap = 14;
    const bw = (800 - pad * 2 - gap * (cols - 1)) / cols;
    const bh = (450 - pad * 2 - gap * (rows - 1)) / rows;
    const fills = ['var(--tone-art)', 'var(--tone-art-2)', 'var(--tone-fg)'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = pad + c * (bw + gap);
        const y = pad + r * (bh + gap);
        art.push(
          <rect
            key={`block-${r}-${c}`}
            x={x}
            y={y}
            width={bw}
            height={bh}
            rx={10}
            fill={(r + c) % 4 === 1 ? fills[(r + 1) % 3] : 'none'}
            stroke={fills[(r + c * 2) % 3]}
            strokeWidth={4}
          />,
        );
      }
    }
    art.push(
      <g key="blocks-chip">
        <rect x={286} y={158} width={228} height={124} rx={18} fill="var(--tone-art)" />
        <text
          x={400}
          y={236}
          textAnchor="middle"
          fontSize={58}
          fontWeight={800}
          fill="var(--tone-bg)"
          style={{ fontFamily: 'var(--type-mono)' }}
        >
          ~ $
        </text>
      </g>,
    );
  } else if (pattern === 'sheets') {
    const sheets = [
      { cx: 296, cy: 230, rot: -7, fill: 'var(--tone-art-2)' },
      { cx: 400, cy: 222, rot: 4, fill: 'var(--tone-art)' },
      { cx: 500, cy: 232, rot: -2, fill: 'var(--tone-bg)' },
    ];
    sheets.forEach((s, i) => {
      art.push(
        <rect
          key={`sheet-${i}`}
          x={s.cx - 128}
          y={s.cy - 142}
          width={256}
          height={284}
          rx={18}
          fill={s.fill}
          stroke="var(--tone-fg)"
          strokeWidth={5}
          transform={`rotate(${s.rot} ${s.cx} ${s.cy})`}
        />,
      );
    });
    for (let i = 0; i < 8; i++) {
      art.push(
        <rect
          key={`sheet-line-${i}`}
          x={394}
          y={140 + i * 25}
          width={i === 0 ? 132 : 96 + rand() * 64}
          height={8}
          rx={4}
          fill="var(--tone-fg)"
          transform="rotate(-2 500 232)"
        />,
      );
    }
    art.push(<circle key="sheet-dot" cx={556} cy={334} r={20} fill="var(--tone-art)" />);
  } else if (pattern === 'nodes') {
    const pts: Array<{ x: number; y: number; r: number }> = [];
    for (let i = 0; i < 24; i++) {
      pts.push({
        x: 90 + rand() * 620,
        y: 70 + rand() * 310,
        r: 6 + rand() * 9,
      });
    }
    const lines: ReactNode[] = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        if (Math.sqrt(dx * dx + dy * dy) < 210) {
          lines.push(
            <line
              key={`edge-${i}-${j}`}
              x1={pts[i].x}
              y1={pts[i].y}
              x2={pts[j].x}
              y2={pts[j].y}
              stroke="var(--tone-art)"
              strokeWidth={2.4}
              opacity={0.3 + rand() * 0.35}
            />,
          );
        }
      }
    }
    art.push(<g key="node-edges">{lines}</g>);
    const fills = ['var(--tone-art)', 'var(--tone-art-2)', 'var(--tone-fg)'];
    pts.forEach((pt, i) => {
      art.push(
        <circle
          key={`node-${i}`}
          cx={pt.x}
          cy={pt.y}
          r={pt.r}
          fill={fills[i % fills.length]}
          stroke="var(--tone-bg)"
          strokeWidth={3}
        />,
      );
    });
    art.push(
      <circle
        key="node-ring"
        cx={400}
        cy={225}
        r={48}
        fill="none"
        stroke="var(--tone-art)"
        strokeWidth={7}
      />,
    );
  } else if (pattern === 'waves') {
    for (let band = 0; band < 5; band++) {
      const yBase = 112 + band * 62;
      const pts: string[] = [];
      for (let x = 0; x <= 800; x += 16) {
        const y = yBase + Math.sin(x * 0.012 + band * 1.3) * 26 + Math.sin(x * 0.028 + band) * 9;
        pts.push(`${x === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`);
      }
      art.push(
        <path
          key={`wave-${band}`}
          d={pts.join(' ')}
          fill="none"
          stroke={band % 2 === 0 ? 'var(--tone-art)' : 'var(--tone-art-2)'}
          strokeWidth={band % 2 === 0 ? 14 : 6}
          strokeLinecap="round"
        />,
      );
    }
    art.push(
      <rect
        key="wave-card"
        x={520}
        y={62}
        width={186}
        height={106}
        rx={16}
        fill="var(--tone-fg)"
        stroke="var(--tone-art)"
        strokeWidth={5}
      />,
    );
    art.push(<circle key="wave-dot" cx={138} cy={86} r={42} fill="var(--tone-art-2)" />);
  } else if (pattern === 'chain') {
    const count = 4;
    const bw = 132;
    const bh = 112;
    const gap = 60;
    const startX = (800 - (bw * count + gap * (count - 1))) / 2;
    const cy = 225;
    for (let i = 0; i < count - 1; i++) {
      const x1 = startX + i * (bw + gap) + bw;
      const x2 = startX + (i + 1) * (bw + gap);
      art.push(
        <line
          key={`chain-link-${i}`}
          x1={x1}
          y1={cy}
          x2={x2}
          y2={cy}
          stroke="var(--tone-art-2)"
          strokeWidth={10}
        />,
      );
      art.push(
        <circle
          key={`chain-knot-${i}`}
          cx={(x1 + x2) / 2}
          cy={cy}
          r={13}
          fill="var(--tone-bg)"
          stroke="var(--tone-art-2)"
          strokeWidth={5}
        />,
      );
    }
    for (let i = 0; i < count; i++) {
      const x = startX + i * (bw + gap);
      const yOff = Math.sin(i * 1.7) * 20;
      art.push(
        <rect
          key={`chain-block-${i}`}
          x={x}
          y={cy - bh / 2 + yOff}
          width={bw}
          height={bh}
          rx={18}
          fill={i % 2 === 0 ? 'var(--tone-art-2)' : 'var(--tone-art)'}
          stroke="var(--tone-fg)"
          strokeWidth={5}
        />,
      );
      art.push(
        <circle
          key={`chain-eye-${i}`}
          cx={x + bw / 2}
          cy={cy + yOff}
          r={17}
          fill={i % 2 === 0 ? 'var(--tone-bg)' : 'var(--tone-fg)'}
        />,
      );
    }
  } else if (pattern === 'route') {
    art.push(
      <g key="route-grid" stroke="var(--tone-fg)" strokeWidth={1.5} opacity={0.22}>
        {[160, 320, 480, 640].map((x) => (
          <line key={`gx-${x}`} x1={x} y1={44} x2={x} y2={406} />
        ))}
        {[120, 225, 330].map((y) => (
          <line key={`gy-${y}`} x1={60} y1={y} x2={740} y2={y} />
        ))}
      </g>,
    );
    const routePts: Array<[number, number]> = [
      [140, 344],
      [248, 280],
      [248, 196],
      [400, 196],
      [400, 118],
      [548, 118],
      [548, 254],
      [668, 254],
      [668, 352],
    ];
    let d = `M ${routePts[0][0]} ${routePts[0][1]}`;
    for (let i = 1; i < routePts.length; i++) {
      d += ` L ${routePts[i][0]} ${routePts[i - 1][1]} L ${routePts[i][0]} ${routePts[i][1]}`;
    }
    art.push(
      <path
        key="route-path"
        d={d}
        fill="none"
        stroke="var(--tone-art)"
        strokeWidth={14}
        strokeLinejoin="round"
        strokeLinecap="round"
      />,
    );
    routePts.forEach(([x, y], i) => {
      art.push(
        <circle
          key={`route-pt-${i}`}
          cx={x}
          cy={y}
          r={13}
          fill={i === 0 || i === routePts.length - 1 ? 'var(--tone-art-2)' : 'var(--tone-fg)'}
          stroke="var(--tone-bg)"
          strokeWidth={4}
        />,
      );
    });
  } else if (pattern === 'face') {
    const cx = 400;
    const cy = 225;
    const b = 150;
    const k = 54;
    art.push(
      <g key="face-corners" stroke="var(--tone-fg)" strokeWidth={8} strokeLinecap="round" fill="none">
        {[
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([sx, sy], i) => (
          <path
            key={`corner-${i}`}
            d={`M ${cx + sx * b} ${cy + sy * b - sy * k} L ${cx + sx * b} ${cy + sy * b} L ${cx + sx * b - sx * k} ${cy + sy * b}`}
          />
        ))}
      </g>,
    );
    art.push(
      <circle
        key="face-disc"
        cx={cx}
        cy={cy}
        r={104}
        fill="var(--tone-art-2)"
        stroke="var(--tone-fg)"
        strokeWidth={7}
      />,
    );
    art.push(
      <rect key="face-mask" x={cx - 96} y={cy - 22} width={192} height={72} rx={24} fill="var(--tone-fg)" />,
    );
    art.push(<circle key="face-eye-1" cx={cx - 42} cy={cy + 14} r={11} fill="var(--tone-art)" />);
    art.push(<circle key="face-eye-2" cx={cx + 42} cy={cy + 14} r={11} fill="var(--tone-art)" />);
    for (let i = 0; i < 4; i++) {
      art.push(
        <rect
          key={`face-bar-${i}`}
          x={640}
          y={108 + i * 26}
          width={86 - i * 12}
          height={10}
          rx={5}
          fill="none"
          stroke="var(--tone-fg)"
          strokeWidth={3}
        />,
      );
    }
  }

  return (
    <div className={className ? `cover-art ${className}` : 'cover-art'} data-tone={tone} {...svgProps}>
      <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <defs>
          <pattern id={uid} width={64} height={64} patternUnits="userSpaceOnUse">
            <circle cx={10} cy={10} r={1.4} fill="var(--tone-line)" />
          </pattern>
        </defs>
        <rect width={800} height={450} fill="var(--tone-bg)" />
        <rect width={800} height={450} fill={`url(#${uid})`} />
        {art}
        <rect
          x={14}
          y={14}
          width={772}
          height={422}
          rx={12}
          fill="none"
          stroke="var(--tone-line)"
          strokeWidth={2}
        />
      </svg>
    </div>
  );
}
