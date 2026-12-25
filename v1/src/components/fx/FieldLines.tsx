'use client';

import { useEffect, useRef } from 'react';
import type { FieldLinesController } from '@/lib/field-lines/controller';
import { resolveSurfacePalettes } from '@/lib/theme/color';
import type { ThemeConfig } from '@/lib/theme/schema';
import { useReducedMotion } from '@/lib/motion/useReducedMotion';

type FieldLinesProps = {
  themeConfig: ThemeConfig;
};

export function FieldLines({ themeConfig }: FieldLinesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const heroEl = document.querySelector<HTMLElement>('[data-hero]');
    if (!heroEl) return;

    let controller: FieldLinesController | null = null;
    let cancelled = false;

    const getSurfaces = () => {
      const name = document.documentElement.getAttribute('data-theme') ?? themeConfig.default;
      const preset = themeConfig.presets[name] ?? themeConfig.presets[themeConfig.default];
      return resolveSurfacePalettes(preset);
    };

    const init = async () => {
      try {
        const mod = await import('@/lib/field-lines/controller');
        if (cancelled) return;
        controller = mod.createFieldLinesController({ canvas, heroEl, getSurfaces, reducedMotion });
      } catch (error) {
        console.error('Unable to initialise field lines', error);
      }
    };

    let cancelIdle: () => void;
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(() => void init(), { timeout: 900 });
      cancelIdle = () => window.cancelIdleCallback(idleId);
    } else {
      const timerId = window.setTimeout(() => void init(), 140);
      cancelIdle = () => window.clearTimeout(timerId);
    }

    return () => {
      cancelled = true;
      cancelIdle();
      controller?.destroy();
    };
  }, [themeConfig, reducedMotion]);

  return <canvas ref={canvasRef} className="field-lines" aria-hidden="true" />;
}
