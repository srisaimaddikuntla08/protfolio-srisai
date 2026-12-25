import { SectionBar } from '@/components/ui/SectionBar';
import type { AchievementsFile } from '@/lib/content/schema';

export function AchievementsSection({ achievements }: { achievements: AchievementsFile }) {
  return (
    <section
      id="achievements"
      className="achievements"
      data-field-section
      data-surface="dark"
      aria-labelledby="achievements-title"
    >
      <div className="shell section-content">
        <SectionBar bar={achievements.bar} />
        <h2 className="ach-heading" id="achievements-title">
          {achievements.titleParts.map((part, i) => (
            <span key={i}>{part.text}</span>
          ))}
        </h2>

        <ol className="ach-list">
          {achievements.items.map((item, i) => (
            <li className="ach-row" key={`${item.title}-${i}`}>
              <span className="ach-badge">{item.badge}</span>
              <h3 className="ach-title">{item.title}</h3>
              <div className="ach-body">
                <p className="ach-detail">{item.detail}</p>
                <p className="ach-context">{item.context}</p>
              </div>
              <div className="ach-links">
                {item.projectSlug ? (
                  <button
                    type="button"
                    className="ach-project-btn"
                    data-open-project={item.projectSlug}
                    aria-haspopup="dialog"
                  >
                    View more info <span aria-hidden="true">↗</span>
                  </button>
                ) : null}
                {item.links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target={link.external ? '_blank' : undefined}
                    rel={link.external ? 'noopener noreferrer' : undefined}
                  >
                    {link.label} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
