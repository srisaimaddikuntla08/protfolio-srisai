'use client';

import { Fragment, useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils/cn';

type SplitHeadingProps = {
  id?: string;
  text: string;
  highlightWords?: string[];
  className?: string;
};

function cleanWord(word: string) {
  return word.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function SplitHeading({ id, text, highlightWords = [], className }: SplitHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const highlights = new Set(highlightWords.map(cleanWord));
  const words = text.trim().split(/\s+/);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      el.classList.add('is-in');
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          el.classList.add('is-in');
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -5% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <h2 id={id} ref={ref} className={cn('split-heading', className)}>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="sw" style={{ '--swi': i } as CSSProperties}>
            <span className={cn('swi', highlights.has(cleanWord(word)) && 'hl')}>{word}</span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </h2>
  );
}
