import { SectionBar } from '@/components/ui/SectionBar';
import { SplitHeading } from '@/components/ui/SplitHeading';
import type { SummaryContent } from '@/lib/content/schema';

export function SummarySection({ summary }: { summary: SummaryContent }) {
  return (
    <section
      id="about"
      className="summary"
      data-field-section
      data-surface="light"
      aria-labelledby="summary-title"
    >
      <div className="shell section-content">
        <SectionBar bar={summary.bar} />
        <SplitHeading id="summary-title" className="summary-title" text={summary.headline} />
        <p className="summary-copy">{summary.copy}</p>
      </div>
    </section>
  );
}
