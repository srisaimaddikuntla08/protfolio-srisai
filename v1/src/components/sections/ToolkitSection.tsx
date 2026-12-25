import { SectionBar } from '@/components/ui/SectionBar';
import { SplitHeading } from '@/components/ui/SplitHeading';
import type { ToolkitFile } from '@/lib/content/schema';

export function ToolkitSection({ toolkit }: { toolkit: ToolkitFile }) {
  return (
    <section
      id="skills"
      className="skills"
      data-field-section
      data-surface="light"
      aria-labelledby="skills-title"
    >
      <div className="shell section-content">
        <SectionBar bar={toolkit.bar} />
        <SplitHeading
          id="skills-title"
          className="skills-big"
          text={toolkit.title}
          highlightWords={[toolkit.highlightWord]}
        />

        <div className="skills-grid">
          {toolkit.groups.map((group) => (
            <article key={group.no} className="skill-tile" data-tone={group.tone} data-tilt>
              <div className="tile-top">
                <span>{group.no}</span>
                <span>{String(group.items.length).padStart(2, '0')}</span>
              </div>
              <h3>{group.title}</h3>
              <ul className="tile-chips">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
