import { HeroField } from '@/components/fx/HeroField';
import type { HeroContent } from '@/lib/content/schema';
import type { ThemeConfig } from '@/lib/theme/schema';

type HeroSectionProps = {
  hero: HeroContent;
  themeConfig: ThemeConfig;
};

export function HeroSection({ hero, themeConfig }: HeroSectionProps) {
  return (
    <section className="hero" id="hero" data-hero aria-labelledby="hero-title">
      <div className="hero-sticky">
        <HeroField themeConfig={themeConfig} />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-topline">
            <span>{hero.topLine}</span>
            <span className="hero-top-right">{hero.topRight}</span>
          </div>

          <h1 className="hero-title" id="hero-title">
            {hero.nameLines.map((line, i) => (
              <span className="hero-line" key={i}>
                <span className={line.style === 'outline' ? 'hero-word hero-word--outline' : 'hero-word'}>
                  {line.text}
                </span>
              </span>
            ))}
          </h1>

          <p className="hero-statement">{hero.statement}</p>

          <div className="hero-bottom">
            <p className="hero-note">{hero.note}</p>
            <div className="hero-side">
              <div className="hero-actions">
                {hero.actions.map((action, i) => {
                  const externalProps = action.external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {};
                  return action.variant === 'primary' ? (
                    <a key={i} className="magnetic" href={action.href} data-magnetic {...externalProps}>
                      {action.label}
                      {action.arrow ? <span aria-hidden="true">{action.arrow}</span> : null}
                    </a>
                  ) : (
                    <a key={i} className="hero-text-link" href={action.href} {...externalProps}>
                      {action.label}
                      {action.arrow ? <span aria-hidden="true">{action.arrow}</span> : null}
                    </a>
                  );
                })}
              </div>
              <ul className="hero-links" aria-label="Profiles">
                {hero.links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noopener noreferrer' : undefined}
                    >
                      {link.label} <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
