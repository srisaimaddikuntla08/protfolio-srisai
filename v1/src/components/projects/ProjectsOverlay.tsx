'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { OverlayEntry } from '@/lib/content/schema';
import { CoverMedia } from './CoverMedia';
import { useReducedMotion } from '@/lib/motion/useReducedMotion';

type ProjectsOverlayProps = {
  entries: OverlayEntry[];
};

type HistoryState = { projectDialog?: string } | null;

function slugFromUrl(): string | null {
  try {
    return new URL(window.location.href).searchParams.get('project');
  } catch {
    return null;
  }
}

function formatPosition(position: number): string {
  return String(position).padStart(2, '0');
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function ProjectsOverlay({ entries }: ProjectsOverlayProps) {
  const entryMap = useMemo(() => new Map(entries.map((entry) => [entry.slug, entry])), [entries]);
  const reduced = useReducedMotion();

  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [previewSlug, setPreviewSlug] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const prevOpenSlugRef = useRef<string | null>(null);

  const openEntry = useCallback(
    (slug: string, opener?: HTMLElement | null) => {
      if (!entryMap.has(slug)) return;
      openerRef.current =
        opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      setPreviewSlug(null);
      previewRef.current?.classList.remove('is-active');
      setOpenSlug(slug);
      if (slugFromUrl() !== slug) {
        const url = new URL(window.location.href);
        url.searchParams.set('project', slug);
        window.history.pushState(
          { projectDialog: slug } satisfies HistoryState,
          '',
          url.pathname + url.search + url.hash,
        );
      }
    },
    [entryMap],
  );

  const navigateEntry = useCallback(
    (slug: string) => {
      if (!entryMap.has(slug)) return;
      setOpenSlug(slug);
      const url = new URL(window.location.href);
      url.searchParams.set('project', slug);
      const state = window.history.state as HistoryState;
      const hasHistoryEntry = Boolean(state && typeof state === 'object' && state.projectDialog);
      window.history.replaceState(
        hasHistoryEntry ? ({ projectDialog: slug } satisfies HistoryState) : null,
        '',
        url.pathname + url.search + url.hash,
      );
    },
    [entryMap],
  );

  const requestClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) return;
    const state = window.history.state as HistoryState;
    if (state && typeof state === 'object' && state.projectDialog) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('project');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    setOpenSlug(null);
  }, []);

  /* initial deep link + browser back/forward */
  useEffect(() => {
    const sync = () => {
      const slug = slugFromUrl();
      if (slug && entryMap.has(slug)) setOpenSlug(slug);
      else setOpenSlug(null);
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [entryMap]);

  /* open/close native dialog with URL state */
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (openSlug) {
      const wasOpen = dialog.open;
      if (!wasOpen) {
        dialog.showModal();
        document.documentElement.classList.add('dialog-open');
      }
      if (prevOpenSlugRef.current !== openSlug && scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
      prevOpenSlugRef.current = openSlug;
      if (!wasOpen) {
        const frame = window.requestAnimationFrame(() => {
          dialog.querySelector<HTMLElement>('[data-dialog-close]')?.focus({ preventScroll: true });
        });
        return () => window.cancelAnimationFrame(frame);
      }
      return;
    }
    prevOpenSlugRef.current = null;
    if (dialog.open) dialog.close();
  }, [openSlug]);

  /* cleanup when dialog closes for any reason */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      document.documentElement.classList.remove('dialog-open');
      const opener = openerRef.current;
      openerRef.current = null;
      setOpenSlug(null);
      window.requestAnimationFrame(() => opener?.focus?.({ preventScroll: true }));
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, []);

  /* delegated click: open buttons + whole-card pointer clicks + close controls */
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      if (target.closest('[data-dialog-close]')) {
        requestClose();
        return;
      }
      if (dialogRef.current?.open) return;

      const openBtn = target.closest<HTMLElement>('[data-open-project]');
      if (openBtn) {
        event.preventDefault();
        const slug = openBtn.dataset.openProject;
        if (slug) openEntry(slug, openBtn);
        return;
      }

      const card = target.closest<HTMLElement>('[data-project-id]');
      if (card && !target.closest('a')) {
        const slug = card.dataset.projectId;
        if (slug) openEntry(slug, card);
      }
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [openEntry, requestClose]);

  /* cursor-following preview card */
  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const card = previewRef.current;
    let activeEl: HTMLElement | null = null;
    let raf = 0;
    let curX = 0;
    let curY = 0;
    let targetX = 0;
    let targetY = 0;

    const clampPosition = (x: number, y: number) => {
      const w = card?.offsetWidth || 286;
      const h = card?.offsetHeight || 320;
      return {
        x: Math.max(10, Math.min(x, window.innerWidth - w - 10)),
        y: Math.max(10, Math.min(y, window.innerHeight - h - 10)),
      };
    };

    const loop = () => {
      raf = 0;
      if (!card) return;
      const dx = targetX - curX;
      const dy = targetY - curY;
      curX += dx * 0.18;
      curY += dy * 0.18;
      const rotate = Math.max(-8, Math.min(8, dx * 0.12 - 2));
      card.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) rotate(${rotate.toFixed(2)}deg) scale(1)`;
      if (activeEl && (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4)) {
        raf = window.requestAnimationFrame(loop);
      }
    };

    const hide = () => {
      if (!activeEl) return;
      activeEl = null;
      setPreviewSlug(null);
      card?.classList.remove('is-active');
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      if (dialogRef.current?.open) {
        hide();
        return;
      }
      const el =
        event.target instanceof Element ? event.target.closest<HTMLElement>('[data-project-id]') : null;

      if (el !== activeEl) {
        if (activeEl) hide();
        if (!el) return;
        activeEl = el;
        const slug = el.dataset.projectId ?? null;
        setPreviewSlug(slug);
        const pos = clampPosition(event.clientX + 26, event.clientY - 46);
        curX = targetX = pos.x;
        curY = targetY = pos.y;
        card?.classList.add('is-active');
        if (card) card.style.transform = `translate3d(${curX}px, ${curY}px, 0) rotate(-2deg) scale(1)`;
        return;
      }

      if (!activeEl) return;
      const pos = clampPosition(event.clientX + 26, event.clientY - 46);
      targetX = pos.x;
      targetY = pos.y;
      if (!raf) raf = window.requestAnimationFrame(loop);
    };

    const onScroll = () => hide();

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
      card?.classList.remove('is-active');
    };
  }, [reduced]);

  const currentIndex = openSlug ? entries.findIndex((entry) => entry.slug === openSlug) : -1;
  const shownEntry = currentIndex >= 0 ? entries[currentIndex] : null;
  const prevEntry =
    shownEntry && entries.length > 1 ? entries[(currentIndex - 1 + entries.length) % entries.length] : null;
  const nextEntry = shownEntry && entries.length > 1 ? entries[(currentIndex + 1) % entries.length] : null;
  const previewEntry = previewSlug ? (entryMap.get(previewSlug) ?? null) : null;

  const metaRows: Array<[string, string]> = shownEntry
    ? [
        ['Year', shownEntry.year],
        ['Type', shownEntry.type],
        ['Stack', shownEntry.stack],
        ...(shownEntry.team ? ([['Team', shownEntry.team]] as Array<[string, string]>) : []),
        ...(shownEntry.timeline ? ([['Timeline', shownEntry.timeline]] as Array<[string, string]>) : []),
        ...(shownEntry.status ? ([['Status', shownEntry.status]] as Array<[string, string]>) : []),
      ]
    : [];

  const hasOverview = Boolean(shownEntry && (shownEntry.overview || shownEntry.problem || shownEntry.role));
  const architecture = shownEntry?.architecture ?? [];
  const highlights = shownEntry?.highlights ?? [];
  const challenges = shownEntry?.challenges ?? [];
  const outcomes = shownEntry?.outcomes ?? [];
  const stackGroups = shownEntry?.stackGroups ?? [];
  const hasOutcomesOrStack = outcomes.length > 0 || stackGroups.length > 0;
  const hasRichSections =
    hasOverview ||
    architecture.length > 0 ||
    highlights.length > 0 ||
    challenges.length > 0 ||
    hasOutcomesOrStack;

  return (
    <>
      <div
        ref={previewRef}
        className="preview-card"
        aria-hidden="true"
        data-tone={previewEntry?.tone ?? 'lime'}
      >
        {previewEntry ? (
          <>
            <div className="preview-top">
              <span>{previewEntry.index}</span>
              <span>{previewEntry.meta}</span>
            </div>
            <div className="preview-art">
              <span className="preview-letter">{previewEntry.name.trim().charAt(0).toUpperCase()}</span>
              <span className="preview-shape preview-shape--one" />
              <span className="preview-shape preview-shape--two" />
            </div>
            <p className="preview-name">{previewEntry.name}</p>
            <p className="preview-note">{previewEntry.blurb}</p>
            <p className="preview-stack">{previewEntry.stack}</p>
            <span className="preview-view">Open project ↗</span>
          </>
        ) : null}
      </div>

      <dialog
        ref={dialogRef}
        className="dossier-dialog"
        data-surface="light"
        aria-labelledby="dossier-title"
        onCancel={(event) => {
          event.preventDefault();
          requestClose();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) requestClose();
        }}
        onKeyDown={(event) => {
          if (!prevEntry || !nextEntry) return;
          if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
            return;
          }
          if (isEditableTarget(event.target)) return;
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            navigateEntry(prevEntry.slug);
          } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            navigateEntry(nextEntry.slug);
          }
        }}
      >
        {shownEntry ? (
          <div ref={scrollRef} className="dossier-scroll">
            <div className="dossier-bar">
              <span className="dossier-type">
                {shownEntry.index} / {formatPosition(entries.length)} · {shownEntry.type}
              </span>
              <div className="dossier-bar-actions">
                {prevEntry && nextEntry ? (
                  <>
                    <button
                      type="button"
                      className="dossier-nav-btn"
                      data-dossier-prev
                      aria-label={`Previous project: ${prevEntry.name}`}
                      onClick={() => navigateEntry(prevEntry.slug)}
                    >
                      <span aria-hidden="true">←</span>
                      <span className="dossier-nav-label">Prev</span>
                    </button>
                    <button
                      type="button"
                      className="dossier-nav-btn"
                      data-dossier-next
                      aria-label={`Next project: ${nextEntry.name}`}
                      onClick={() => navigateEntry(nextEntry.slug)}
                    >
                      <span className="dossier-nav-label">Next</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </>
                ) : null}
                <button type="button" className="dossier-close" data-dialog-close>
                  Close <span aria-hidden="true">✕</span>
                </button>
              </div>
            </div>

            <div className="dossier-body">
              <div className="dossier-head">
                <div>
                  <div className="dossier-kicker-row">
                    <p className="dossier-index">{shownEntry.index} / Project</p>
                    {shownEntry.metric ? (
                      <span className="dossier-metric">
                        <strong>{shownEntry.metric.value}</strong> {shownEntry.metric.label}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="dossier-title" id="dossier-title">
                    {shownEntry.name}
                  </h2>
                  <p className="dossier-blurb">{shownEntry.blurb}</p>
                  <div className="dossier-links">
                    {shownEntry.links.length > 0 ? (
                      shownEntry.links.map((link) => (
                        <a
                          key={link.href}
                          href={link.href}
                          target={link.external ? '_blank' : undefined}
                          rel={link.external ? 'noopener noreferrer' : undefined}
                        >
                          {link.label} <span aria-hidden="true">↗</span>
                        </a>
                      ))
                    ) : (
                      <span className="dossier-nolink">No public link</span>
                    )}
                  </div>
                </div>

                <dl className="dossier-meta">
                  {metaRows.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="dossier-art" data-tone={shownEntry.tone}>
                <CoverMedia
                  cover={shownEntry.cover}
                  pattern={shownEntry.pattern}
                  tone={shownEntry.tone}
                  slug={shownEntry.slug}
                  name={shownEntry.name}
                  sizes="(min-width: 960px) 960px, 92vw"
                />
              </div>

              <ul className="dossier-facts">
                {shownEntry.facts.map((fact, i) => (
                  <li key={`${fact.label}-${i}`}>
                    <strong>{fact.label}</strong>
                    <span>{fact.value}</span>
                  </li>
                ))}
              </ul>

              {hasRichSections ? (
                <div className="dossier-sections">
                  {hasOverview ? (
                    <section className="dossier-section" aria-labelledby="dossier-overview-heading">
                      <h3 className="dossier-section-kicker" id="dossier-overview-heading">
                        Overview &amp; Problem
                      </h3>
                      {shownEntry.role ? (
                        <p className="dossier-role">
                          <span>Role</span>
                          <strong>{shownEntry.role}</strong>
                        </p>
                      ) : null}
                      {shownEntry.overview || shownEntry.problem ? (
                        <div
                          className={
                            shownEntry.overview && shownEntry.problem
                              ? 'dossier-prose-grid dossier-prose-grid--two'
                              : 'dossier-prose-grid'
                          }
                        >
                          {shownEntry.overview ? (
                            <div className="dossier-prose-col">
                              <h4 className="dossier-subhead">Overview</h4>
                              <p className="dossier-prose">{shownEntry.overview}</p>
                            </div>
                          ) : null}
                          {shownEntry.problem ? (
                            <div className="dossier-prose-col">
                              <h4 className="dossier-subhead">Problem</h4>
                              <p className="dossier-prose">{shownEntry.problem}</p>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </section>
                  ) : null}

                  {architecture.length > 0 ? (
                    <section className="dossier-section" aria-labelledby="dossier-arch-heading">
                      <h3 className="dossier-section-kicker" id="dossier-arch-heading">
                        Architecture &amp; Flow
                      </h3>
                      <ol
                        className={
                          architecture.length >= 4 ? 'dossier-arch dossier-arch--grid' : 'dossier-arch'
                        }
                      >
                        {architecture.map((step, i) => (
                          <li key={`${step.label}-${i}`} className="dossier-arch-step">
                            <span className="dossier-arch-no">{formatPosition(i + 1)}</span>
                            <div className="dossier-arch-copy">
                              <strong>{step.label}</strong>
                              <p>{step.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>
                  ) : null}

                  {highlights.length > 0 ? (
                    <section className="dossier-section" aria-labelledby="dossier-highlights-heading">
                      <h3 className="dossier-section-kicker" id="dossier-highlights-heading">
                        Key Features &amp; Highlights
                      </h3>
                      <ul className="dossier-bullets">
                        {highlights.map((item, i) => (
                          <li key={`${i}-${item.slice(0, 24)}`}>{item}</li>
                        ))}
                      </ul>
                    </section>
                  ) : null}

                  {challenges.length > 0 ? (
                    <section className="dossier-section" aria-labelledby="dossier-challenges-heading">
                      <h3 className="dossier-section-kicker" id="dossier-challenges-heading">
                        Engineering Notes &amp; Trade-offs
                      </h3>
                      <div
                        className={
                          challenges.length >= 2
                            ? 'dossier-challenges dossier-challenges--grid'
                            : 'dossier-challenges'
                        }
                      >
                        {challenges.map((challenge, i) => (
                          <article key={`${challenge.title}-${i}`} className="dossier-challenge-card">
                            <h4>{challenge.title}</h4>
                            <p>{challenge.detail}</p>
                          </article>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  {hasOutcomesOrStack ? (
                    <section className="dossier-section" aria-labelledby="dossier-outcomes-heading">
                      <h3 className="dossier-section-kicker" id="dossier-outcomes-heading">
                        {outcomes.length > 0 && stackGroups.length > 0
                          ? 'Outcomes & Stack Breakdown'
                          : outcomes.length > 0
                            ? 'Outcomes'
                            : 'Stack Breakdown'}
                      </h3>
                      <div
                        className={
                          outcomes.length > 0 && stackGroups.length > 0
                            ? 'dossier-split dossier-split--two'
                            : 'dossier-split'
                        }
                      >
                        {outcomes.length > 0 ? (
                          <div className="dossier-outcomes-block">
                            <h4 className="dossier-subhead">Outcomes</h4>
                            <ul className="dossier-bullets">
                              {outcomes.map((item, i) => (
                                <li key={`${i}-${item.slice(0, 24)}`}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {stackGroups.length > 0 ? (
                          <div className="dossier-stack-groups">
                            {stackGroups.map((group, i) => (
                              <div key={`${group.label}-${i}`} className="dossier-stack-group">
                                <h4 className="dossier-subhead">{group.label}</h4>
                                <ul className="dossier-chips">
                                  {group.items.map((item) => (
                                    <li key={item}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </section>
                  ) : null}
                </div>
              ) : null}

              {prevEntry && nextEntry ? (
                <nav className="dossier-pager" aria-label="Project navigation">
                  <button
                    type="button"
                    className="dossier-pager-btn dossier-pager-btn--prev"
                    onClick={() => navigateEntry(prevEntry.slug)}
                  >
                    <span className="dossier-pager-dir">← Previous</span>
                    <span className="dossier-pager-name">{prevEntry.name}</span>
                  </button>
                  <button
                    type="button"
                    className="dossier-pager-btn dossier-pager-btn--next"
                    onClick={() => navigateEntry(nextEntry.slug)}
                  >
                    <span className="dossier-pager-dir">Next →</span>
                    <span className="dossier-pager-name">{nextEntry.name}</span>
                  </button>
                </nav>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
