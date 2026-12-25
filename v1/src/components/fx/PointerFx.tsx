'use client';

import { useEffect } from 'react';
import { useReducedMotion } from '@/lib/motion/useReducedMotion';

/**
 * Delegated pointer effects for [data-tilt] and [data-magnetic] elements so
 * cards and buttons stay server-rendered with zero per-element listeners.
 */
export function PointerFx() {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let currentTilt: HTMLElement | null = null;
    let currentMag: HTMLElement | null = null;
    let raf = 0;
    let lastEvent: PointerEvent | null = null;

    const resetTilt = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
    };

    const resetMag = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.transform = '';
    };

    const process = () => {
      raf = 0;
      const event = lastEvent;
      if (!event) return;
      const target = event.target instanceof Element ? event.target : null;

      const tilt = target?.closest<HTMLElement>('[data-tilt]') ?? null;
      if (tilt !== currentTilt) {
        resetTilt(currentTilt);
        currentTilt = tilt;
      }
      if (tilt) {
        const rect = tilt.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const px = (event.clientX - rect.left) / rect.width;
          const py = (event.clientY - rect.top) / rect.height;
          tilt.style.setProperty('--ry', `${((px - 0.5) * 7).toFixed(2)}deg`);
          tilt.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`);
        }
      }

      const mag = target?.closest<HTMLElement>('[data-magnetic]') ?? null;
      if (mag !== currentMag) {
        resetMag(currentMag);
        currentMag = mag;
      }
      if (mag) {
        const rect = mag.getBoundingClientRect();
        const tx = (event.clientX - (rect.left + rect.width / 2)) * 0.18;
        const ty = (event.clientY - (rect.top + rect.height / 2)) * 0.26;
        mag.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      lastEvent = event;
      if (!raf) raf = window.requestAnimationFrame(process);
    };

    const onLeave = () => {
      resetTilt(currentTilt);
      currentTilt = null;
      resetMag(currentMag);
      currentMag = null;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      resetTilt(currentTilt);
      resetMag(currentMag);
    };
  }, [reduced]);

  return null;
}
