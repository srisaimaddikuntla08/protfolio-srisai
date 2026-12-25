'use client';

import { useEffect, useRef, useState } from 'react';
import type { FieldController } from '@/lib/field/controller';
import { resolveFieldPalette } from '@/lib/theme/color';
import type { ThemeConfig } from '@/lib/theme/schema';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from '@/lib/motion/useReducedMotion';

type HeroFieldProps = {
  themeConfig: ThemeConfig;
};

export function HeroField({ themeConfig }: HeroFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const [generation, setGeneration] = useState(0);
  const [status, setStatus] = useState<'idle' | 'ready' | 'fallback'>('idle');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const heroEl = canvas.closest<HTMLElement>('[data-hero]');
    if (!heroEl) return;

    let controller: FieldController | null = null;
    let cancelled = false;

    const getPalette = () => {
      const name = document.documentElement.getAttribute('data-theme') ?? themeConfig.default;
      const preset = themeConfig.presets[name] ?? themeConfig.presets[themeConfig.default];
      return resolveFieldPalette(preset);
    };

    const init = async () => {
      try {
        const mod = await import('@/lib/field/controller');
        if (cancelled) return;
        controller = mod.createFieldController({
          canvas,
          heroEl,
          getPalette,
          reducedMotion,
          onReady: () => {
            if (cancelled) return;
            heroEl.classList.add('field-ready');
            setStatus('ready');
          },
          onContextLost: () => {
            if (cancelled) return;
            if (generation >= 2) {
              heroEl.classList.add('field-fallback');
              setStatus('fallback');
            } else {
              setGeneration((value) => value + 1);
            }
          },
        });
        if (!controller && !cancelled) {
          heroEl.classList.add('field-fallback');
          setStatus('fallback');
        }
      } catch (error) {
        console.error('Unable to initialise hero field', error);
        if (!cancelled) {
          heroEl.classList.add('field-fallback');
          setStatus('fallback');
        }
      }
    };

    let cancelIdle: () => void;
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(() => void init(), { timeout: 500 });
      cancelIdle = () => window.cancelIdleCallback(idleId);
    } else {
      const timerId = window.setTimeout(() => void init(), 60);
      cancelIdle = () => window.clearTimeout(timerId);
    }

    return () => {
      cancelled = true;
      cancelIdle();
      controller?.destroy();
      heroEl.classList.remove('field-ready');
    };
  }, [themeConfig, reducedMotion, generation]);

  return (
    <canvas
      key={generation}
      ref={canvasRef}
      className={cn('hero-canvas', status === 'ready' && 'is-ready')}
      aria-hidden="true"
    />
  );
}
