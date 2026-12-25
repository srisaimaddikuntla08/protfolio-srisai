'use client';

import { useEffect, useRef } from 'react';

type CountUpProps = {
  value: number;
  decimals?: number;
};

function format(value: number, decimals: number) {
  return decimals ? value.toFixed(decimals) : Math.round(value).toLocaleString('en-US');
}

export function CountUp({ value, decimals = 0 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      el.textContent = format(value, decimals);
      return;
    }

    let raf = 0;
    let started = false;
    const run = () => {
      started = true;
      const start = performance.now();
      const duration = 1500;
      const ease = (x: number) => 1 - Math.pow(1 - x, 3);
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        el.textContent = format(value * ease(p), decimals);
        if (p < 1) {
          raf = window.requestAnimationFrame(step);
        } else {
          el.textContent = format(value, decimals);
        }
      };
      raf = window.requestAnimationFrame(step);
    };

    el.textContent = format(0, decimals);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || started) continue;
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [value, decimals]);

  return <span ref={ref}>{format(value, decimals)}</span>;
}
