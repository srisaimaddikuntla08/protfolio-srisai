import type { CSSProperties } from 'react';
import { CountUp } from '@/components/ui/CountUp';
import { SectionBar } from '@/components/ui/SectionBar';
import type { ExperienceFile } from '@/lib/content/schema';

export function ExperienceSection({ experience }: { experience: ExperienceFile }) {
  if (experience.items.length === 0) return null;

  return (
    <section
      id="experience"
      className="experience"
      data-field-section
      data-surface="light"
      aria-labelledby="xp-title"
    >
      <div className="shell section-content">
        <SectionBar bar={experience.bar} />
        <h2 className="xp-heading" id="xp-title">
          {experience.titleParts.map((part, i) => (
            <span key={i}>{part.text}</span>
          ))}
        </h2>
      </div>

      <div className="xp-stack">
        {experience.items.map((item, i) => {
          const company = item.company.join(' ');
          return (
            <article
              key={company}
              className="xp-card"
              data-tone={item.tone}
              style={{ '--i': i } as CSSProperties}
            >
              <div className="xp-aside">
                <p className="xp-label">{item.label}</p>
                <h3 className="xp-role">{item.role}</h3>
                <p className="xp-company">{company}</p>
              </div>

              <div className="xp-main">
                <p className="xp-summary">{item.summary}</p>

                <ul className="xp-stats" aria-label={`${item.role} at ${company} key results`}>
                  {item.stats.map((stat, j) => (
                    <li key={j} className="xp-stat">
                      <span className="metric-value">
                        {stat.prefix ? <span>{stat.prefix}</span> : null}
                        <CountUp value={stat.value} decimals={stat.decimals} />
                        {stat.suffix ? <i>{stat.suffix}</i> : null}
                      </span>
                      <span className="metric-label">{stat.label}</span>
                    </li>
                  ))}
                </ul>

                <ul className="xp-bullets">
                  {item.highlights.map((highlight, j) => (
                    <li key={j}>{highlight}</li>
                  ))}
                </ul>

                {item.links.length > 0 ? (
                  <div className="xp-links">
                    {item.links.map((link) => (
                      <a
                        key={link.href}
                        className="xp-link"
                        href={link.href}
                        target={link.external ? '_blank' : undefined}
                        rel={link.external ? 'noopener noreferrer' : undefined}
                      >
                        {link.label} <span aria-hidden="true">↗</span>
                      </a>
                    ))}
                  </div>
                ) : null}

                {item.chips.length > 0 ? (
                  <ul className="xp-chips" aria-label={`${item.role} at ${company} technologies`}>
                    {item.chips.map((chip) => (
                      <li key={chip}>{chip}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
