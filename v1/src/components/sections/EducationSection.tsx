import { SectionBar } from '@/components/ui/SectionBar';
import type { EducationFile } from '@/lib/content/schema';

export function EducationSection({ education }: { education: EducationFile }) {
  return (
    <section
      id="education"
      className="education"
      data-field-section
      data-surface="light"
      aria-labelledby="education-title"
    >
      <div className="shell section-content">
        <SectionBar bar={education.bar} />
        <h2 className="section-big" id="education-title">
          {education.titleParts.map((part, i) =>
            part.style === 'serif-em' ? (
              <em key={i} className="serif-em">
                {part.text}
              </em>
            ) : (
              <span key={i}>{part.text}</span>
            ),
          )}
        </h2>

        <div className="edu-strip">
          {education.strip.map((item) => (
            <p key={item.label}>
              <strong>{item.label}</strong>
              {item.body}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
