'use client';

import { useCallback, useEffect, useRef, useState, type FocusEvent } from 'react';
import type { ProjectsFile } from '@/lib/content/schema';
import { ProjectPanel } from '@/components/projects/ProjectPanel';
import { SectionBar } from '@/components/ui/SectionBar';
import { subscribeFrame } from '@/lib/motion/frame';
import { useReducedMotion } from '@/lib/motion/useReducedMotion';
import { cn } from '@/lib/utils/cn';

type ProjectsRailProps = {
  projects: ProjectsFile;
};

const pad = (n: number) => String(n).padStart(2, '0');

export function ProjectsRail({ projects }: ProjectsRailProps) {
  const reduced = useReducedMotion();
  const items = projects.items;
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const maxRef = useRef(0);
  const progressRef = useRef(0);

  const [isStatic, setIsStatic] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  /* static when narrow viewport or reduced motion */
  useEffect(() => {
    const query = window.matchMedia('(max-width: 920px)');
    const update = () => setIsStatic(reduced || query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [reduced]);

  /* measure + pin height */
  const layout = useCallback(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    if (isStatic) {
      section.style.height = '';
      track.style.transform = '';
      maxRef.current = 0;
      progressRef.current = 0;
      if (progressBarRef.current) progressBarRef.current.style.transform = 'scaleX(0)';
      return;
    }

    track.style.transform = 'translate3d(0, 0, 0)';
    const maxX = Math.max(0, track.scrollWidth - window.innerWidth);
    maxRef.current = maxX;
    section.style.height = `${window.innerHeight + maxX}px`;
    progressRef.current = 0;
  }, [isStatic]);

  useEffect(() => {
    layout();
    const track = trackRef.current;
    let observer: ResizeObserver | null = null;
    if (track && 'ResizeObserver' in window) {
      observer = new ResizeObserver(layout);
      observer.observe(track);
    }
    window.addEventListener('resize', layout, { passive: true });
    const fonts = document.fonts?.ready;
    if (fonts) void fonts.then(layout).catch(() => {});
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', layout);
    };
  }, [layout]);

  /* pinned rail progress */
  useEffect(() => {
    if (isStatic) return;
    return subscribeFrame(() => {
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track) return;
      const total = section.offsetHeight - window.innerHeight;
      if (total <= 0) return;
      const rect = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -rect.top / total));
      progressRef.current += (p - progressRef.current) * 0.16;
      if (Math.abs(p - progressRef.current) < 0.0004) progressRef.current = p;
      track.style.transform = `translate3d(${(-maxRef.current * progressRef.current).toFixed(2)}px, 0, 0)`;
      if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      const idx = Math.min(items.length - 1, Math.round(p * (items.length - 1)));
      setActiveIndex((current) => (current === idx ? current : idx));
    });
  }, [isStatic, items.length]);

  /* static scroller: track nearest panel */
  useEffect(() => {
    if (!isStatic) return;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const onScroll = () => {
      const panels = Array.from(track.children) as HTMLElement[];
      const center = viewport.scrollLeft + viewport.clientWidth / 2;
      let best = 0;
      let bestDistance = Infinity;
      panels.forEach((panel, i) => {
        const panelCenter = panel.offsetLeft + panel.offsetWidth / 2;
        const distance = Math.abs(panelCenter - center);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      setActiveIndex(best);
    };

    viewport.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => viewport.removeEventListener('scroll', onScroll);
  }, [isStatic]);

  const goToIndex = useCallback(
    (index: number) => {
      const next = Math.min(items.length - 1, Math.max(0, index));
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track) return;

      if (isStatic) {
        const panel = track.children[next] as HTMLElement | undefined;
        panel?.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          inline: 'center',
          block: 'nearest',
        });
        return;
      }

      const total = Math.max(0, section.offsetHeight - window.innerHeight);
      const top = section.offsetTop + (next / Math.max(1, items.length - 1)) * total;
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    },
    [isStatic, items.length, reduced],
  );

  /* bring off-screen panel into view when focused via keyboard */
  const handleFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    const panel = (event.target as Element).closest<HTMLElement>('.panel');
    if (!track || !panel) return;
    const rect = panel.getBoundingClientRect();
    if (rect.left >= 0 && rect.right <= window.innerWidth) return;
    const idx = Array.from(track.children).indexOf(panel);
    if (idx < 0) return;

    if (isStatic) {
      panel.scrollIntoView({ inline: 'center', block: 'nearest' });
      return;
    }
    const section = sectionRef.current;
    if (!section) return;
    const total = Math.max(0, section.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: section.offsetTop + (idx / Math.max(1, items.length - 1)) * total,
      behavior: 'auto',
    });
  };

  return (
    <section
      id="work"
      ref={sectionRef}
      className={cn('work', isStatic && 'is-static')}
      data-field-section
      data-surface="dark"
      aria-labelledby="work-title"
    >
      <div className="work-sticky">
        <div className="work-head section-content">
          <div>
            <SectionBar bar={projects.bar} />
            <h2 className="work-title" id="work-title">
              {projects.titleParts.map((part, i) => (
                <span key={i} className={part.style === 'outline' ? 'outline' : undefined}>
                  {part.text}
                </span>
              ))}
            </h2>
          </div>
          <div className="work-meta">
            <span className="work-counter" aria-live="polite">
              {pad(activeIndex + 1)} / {pad(items.length)}
            </span>
            <div className="rail-controls">
              <button
                className="rail-btn"
                type="button"
                aria-label="Previous project"
                disabled={activeIndex <= 0}
                onClick={() => goToIndex(activeIndex - 1)}
              >
                ←
              </button>
              <button
                className="rail-btn"
                type="button"
                aria-label="Next project"
                disabled={activeIndex >= items.length - 1}
                onClick={() => goToIndex(activeIndex + 1)}
              >
                →
              </button>
            </div>
            <span className="work-hint">
              {projects.hint} <i aria-hidden="true">→</i>
            </span>
          </div>
        </div>

        <div className="work-viewport" ref={viewportRef}>
          <div className="work-track" ref={trackRef} onFocusCapture={handleFocusCapture}>
            {items.map((project) => (
              <ProjectPanel key={project.slug} project={project} />
            ))}
          </div>
        </div>

        <div className="work-progress section-content" aria-hidden="true">
          <span ref={progressBarRef} />
        </div>
      </div>
    </section>
  );
}
