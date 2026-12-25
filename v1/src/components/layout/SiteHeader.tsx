'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SiteContent } from '@/lib/content/schema';
import type { ThemeColors } from '@/lib/theme/schema';

export type ThemeOption = {
  id: string;
  label: string;
  colors: ThemeColors;
};

type SiteHeaderProps = {
  site: SiteContent;
  themes: ThemeOption[];
  defaultTheme: string;
};

export function SiteHeader({ site, themes, defaultTheme }: SiteHeaderProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(defaultTheme);

  /* Start the hero entrance once the page is interactive. */
  useEffect(() => {
    document.documentElement.classList.add('is-ready');
  }, []);

  const applyTheme = useCallback((id: string) => {
    document.documentElement.setAttribute('data-theme', id);
    try {
      window.localStorage.setItem('v1-theme', id);
    } catch {
      /* storage unavailable */
    }
    setTheme(id);
    window.dispatchEvent(new Event('themechange'));
  }, []);

  const openMenu = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    const currentTheme = document.documentElement.getAttribute('data-theme');
    if (currentTheme && currentTheme !== theme) setTheme(currentTheme);
    dialog.showModal();
    document.documentElement.classList.add('dialog-open');
    setMenuOpen(true);
  };

  const closeMenu = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
  }, []);

  const handleDialogClose = () => {
    document.documentElement.classList.remove('dialog-open');
    setMenuOpen(false);
  };

  const handleBackdrop = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) closeMenu();
  };

  return (
    <>
      <header className="hud-bar">
        <a className="hud-brand" href="#top">
          <span className="hud-mark" aria-hidden="true">
            {site.initials}
          </span>
          <span>{site.name}</span>
        </a>
        <div className="hud-actions">
          <button
            className="hud-btn hud-menu-btn"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="index-menu"
            aria-label="Open index menu"
            onClick={openMenu}
          >
            <span className="hud-btn-text">Index</span>
            <span className="menu-lines" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      <dialog
        id="index-menu"
        ref={dialogRef}
        className="index-dialog"
        aria-labelledby="menu-title"
        onClose={handleDialogClose}
        onClick={handleBackdrop}
      >
        <button
          className="hud-btn index-close"
          type="button"
          onClick={closeMenu}
          aria-label="Close index menu"
        >
          Close <span aria-hidden="true">✕</span>
        </button>
        <div className="index-inner">
          <div>
            <p className="menu-kicker" id="menu-title">
              {site.menuKicker}
            </p>
            <nav className="menu-links" aria-label="Full-screen index">
              {site.nav.map((item, i) => (
                <a key={item.href} href={item.href} onClick={closeMenu}>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
          <div className="menu-side">
            <div>
              <p className="menu-label">Elsewhere</p>
              <div className="menu-side-links">
                {site.socials.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                  >
                    {item.label} {item.external ? '↗' : '→'}
                  </a>
                ))}
              </div>
            </div>
            <fieldset className="theme-group">
              <legend className="menu-label">Surface</legend>
              <div className="theme-options">
                {themes.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className="theme-btn"
                    aria-pressed={theme === option.id}
                    onClick={() => applyTheme(option.id)}
                  >
                    <span className="theme-swatch" aria-hidden="true">
                      <i style={{ background: option.colors.ink }} />
                      <i style={{ background: option.colors.lime }} />
                      <i style={{ background: option.colors.pink }} />
                    </span>
                    {option.label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      </dialog>
    </>
  );
}
